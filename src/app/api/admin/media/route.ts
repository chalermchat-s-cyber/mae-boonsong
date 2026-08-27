import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { optimizeImage, removePublicMedia, sniffImageBytes } from "@/lib/media-storage";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

const BUCKET = "product-media";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

function mediaError(error: unknown, fallback: string) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : fallback },
    { status: 500 },
  );
}

type MediaRecord = {
  id: string;
  bucket: string;
  path: string;
  name: string;
  mimeType: string;
  sizeBytes: bigint;
  source: "CATALOG" | "UPLOAD";
  createdAt: Date;
  uploader: { displayName: string; email: string | null } | null;
};

function publicUrl(record: Pick<MediaRecord, "bucket" | "path">) {
  if (record.bucket === "public") return `/${record.path}`;
  return createAdminClient().storage.from(record.bucket).getPublicUrl(record.path)
    .data.publicUrl;
}

function present(record: MediaRecord) {
  return {
    id: record.id,
    name: record.name,
    url: publicUrl(record),
    type: record.mimeType,
    size: Number(record.sizeBytes),
    source: record.source.toLowerCase(),
    by: record.uploader?.displayName || record.uploader?.email || "ระบบ",
    uploadedAt: record.createdAt.toISOString().slice(0, 10),
  };
}

/** Lists catalog and uploaded images stored in the MediaAsset table. */
export async function GET() {
  try {
    await requirePermission("media.read");
    const media = await prisma.mediaAsset.findMany({
      include: {
        uploader: { select: { displayName: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(media.map(present));
  } catch (error) {
    return mediaError(error, "โหลดมีเดียไม่สำเร็จ");
  }
}

/**
 * Validates image magic bytes, resizes and compresses it to WebP, uploads the
 * optimized file to Supabase Storage, and persists metadata in MediaAsset.
 */
export async function POST(req: Request) {
  try {
    const auth = await requirePermission("media.manage");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "file is required" }, { status: 422 });
    }
    if (file.size > MAX_SOURCE_BYTES) {
      return NextResponse.json(
        { error: "ไฟล์ต้นฉบับต้องมีขนาดไม่เกิน 25 MB" },
        { status: 413 },
      );
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const kind = sniffImageBytes(bytes);
    if (!kind) {
      return NextResponse.json(
        { error: "รองรับเฉพาะ PNG, JPEG, WebP และ GIF" },
        { status: 415 },
      );
    }
    const optimized = await optimizeImage(bytes);
    const supabase = createAdminClient();
    const { data: bucket } = await supabase.storage.getBucket(BUCKET);
    if (!bucket) {
      const { error } = await supabase.storage.createBucket(BUCKET, {
        public: true,
        fileSizeLimit: MAX_IMAGE_BYTES,
        allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
      });
      if (error) throw error;
    }
    const path = `${auth.userId}/${crypto.randomUUID()}.${optimized.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, optimized.bytes, {
        contentType: optimized.mime,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) throw uploadError;
    const audit = requestAudit(req);
    try {
      const asset = await prisma.$transaction(async (tx) => {
        const created = await tx.mediaAsset.create({
          data: {
            bucket: BUCKET,
            path,
            name: file.name,
            mimeType: optimized.mime,
            sizeBytes: optimized.bytes.length,
            width: optimized.width,
            height: optimized.height,
            source: "UPLOAD",
            uploadedById: auth.userId,
          },
          include: {
            uploader: { select: { displayName: true, email: true } },
          },
        });
        await tx.adminAuditLog.create({
          data: {
            actorId: auth.userId,
            action: "media.create",
            entityType: "MediaAsset",
            entityId: created.id,
            after: {
              bucket: BUCKET,
              path,
              name: file.name,
              mimeType: optimized.mime,
              originalBytes: file.size,
              optimizedBytes: optimized.bytes.length,
              width: optimized.width,
              height: optimized.height,
            },
            ...audit,
          },
        });
        return created;
      });
      return NextResponse.json(present(asset), { status: 201 });
    } catch (error) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw error;
    }
  } catch (error) {
    return mediaError(error, "อัปโหลดรูปไม่สำเร็จ");
  }
}

/**
 * Deletes media that is not referenced by an active product. Catalog and upload
 * assets are both removable; public/ files and Supabase objects are cleaned up.
 */
export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("media.manage");
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids)
      ? [...new Set<string>(body.ids.map((id: unknown) => String(id)).filter(Boolean))]
      : [];
    const assets = await prisma.mediaAsset.findMany({
      where: { id: { in: ids } },
      include: {
        uploader: { select: { displayName: true, email: true } },
      },
    });
    const products = await prisma.product.findMany({
      where: { active: true },
      select: { id: true, data: true },
    });
    const referenced = new Set(
      products.flatMap((product) => {
        const data =
          product.data && typeof product.data === "object"
            ? (product.data as { image?: unknown })
            : {};
        return typeof data.image === "string" ? [data.image] : [];
      }),
    );
    const blocked = assets.filter((asset) => referenced.has(publicUrl(asset)));
    if (blocked.length) {
      return NextResponse.json(
        { error: `มีรูป ${blocked.length} รายการที่สินค้ากำลังใช้งานอยู่` },
        { status: 409 },
      );
    }
    const audit = requestAudit(req);
    await prisma.$transaction(async (tx) => {
      await tx.mediaAsset.deleteMany({
        where: { id: { in: assets.map(({ id }) => id) } },
      });
      if (assets.length) {
        await tx.adminAuditLog.createMany({
          data: assets.map((asset) => ({
            actorId: auth.userId,
            action: "media.delete",
            entityType: "MediaAsset",
            entityId: asset.id,
            before: {
              bucket: asset.bucket,
              path: asset.path,
              name: asset.name,
            },
            ipAddress: audit.ipAddress,
            userAgent: audit.userAgent,
          })),
        });
      }
    });
    const byBucket = Map.groupBy(assets, (asset) => asset.bucket);
    const storageErrors: string[] = [];
    for (const [bucket, bucketAssets] of byBucket) {
      if (bucket === "public") {
        for (const asset of bucketAssets) {
          try {
            await removePublicMedia(asset.path);
          } catch (error) {
            storageErrors.push(
              error instanceof Error ? error.message : `ลบ ${asset.path} ไม่สำเร็จ`,
            );
          }
        }
        continue;
      }
      const { error } = await createAdminClient()
        .storage.from(bucket)
        .remove(bucketAssets.map(({ path }) => path));
      if (error) storageErrors.push(error.message);
    }
    return NextResponse.json({
      ok: true,
      removed: assets.length,
      storageWarning: storageErrors.length ? storageErrors.join("; ") : undefined,
    });
  } catch (error) {
    return mediaError(error, "ลบมีเดียไม่สำเร็จ");
  }
}
