import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/* Storage adapter — the ONLY place that touches file bytes. Currently writes to
 * public/uploads/ (works in dev; serverless prod is read-only). Swapping to
 * Supabase Storage per the roadmap = replace saveImage/removeFile with bucket
 * upload/remove and return the public URL; every caller stays unchanged. */

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

/**
 * Raster-image allowlist, validated by MAGIC BYTES — `file.type` is
 * client-controlled and must never be trusted. SVG is deliberately absent:
 * an uploaded SVG served from the app origin is stored XSS.
 */
export function sniffImageBytes(
  buf: Buffer,
): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // WebP: "RIFF"…"WEBP"
  if (
    buf.subarray(0, 4).toString("latin1") === "RIFF" &&
    buf.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  // GIF: "GIF87a" / "GIF89a"
  const gif = buf.subarray(0, 6).toString("latin1");
  if (gif === "GIF87a" || gif === "GIF89a") {
    return { ext: "gif", mime: "image/gif" };
  }
  return null;
}

export type OptimizedImage = {
  bytes: Buffer;
  ext: "webp";
  mime: "image/webp";
  width: number;
  height: number;
};

/**
 * Normalizes uploaded raster images for the storefront. EXIF orientation is
 * applied, dimensions are capped, metadata is removed, and the result is
 * encoded as WebP. Larger results are progressively resized and compressed.
 */
export async function optimizeImage(bytes: Buffer): Promise<OptimizedImage> {
  const attempts = [
    { dimension: 2000, quality: 84 },
    { dimension: 1600, quality: 74 },
    { dimension: 1200, quality: 64 },
  ];
  let output: Buffer | null = null;
  let info: { width: number; height: number } | null = null;

  for (const attempt of attempts) {
    const result = await sharp(bytes, {
      animated: false,
      limitInputPixels: 40_000_000,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: attempt.dimension,
        height: attempt.dimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: attempt.quality, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    output = result.data;
    info = { width: result.info.width, height: result.info.height };
    if (output.length <= 5 * 1024 * 1024) break;
  }

  if (!output || !info || output.length > 5 * 1024 * 1024) {
    throw new Error("ไม่สามารถปรับรูปให้มีขนาดเหมาะสมได้");
  }
  return {
    bytes: output,
    ext: "webp",
    mime: "image/webp",
    width: info.width,
    height: info.height,
  };
}

/**
 * Validate + persist an uploaded image. Returns null when the bytes are not a
 * real raster image from the allowlist. The stored filename's extension comes
 * from the SNIFFED type — the user-supplied name is metadata only, never a path.
 */
export async function saveImage(
  id: string,
  file: File,
): Promise<{ url: string; mime: string } | null> {
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniffImageBytes(buf);
  if (!kind) return null;
  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${id}.${kind.ext}`;
  await writeFile(path.join(UPLOAD_DIR, filename), buf);
  return { url: `/uploads/${filename}`, mime: kind.mime };
}

export async function removeFile(url: string): Promise<void> {
  if (!url.startsWith("/uploads/")) return;
  try {
    await unlink(path.join(UPLOAD_DIR, path.basename(url)));
  } catch {
    // file already gone — metadata removal proceeds anyway
  }
}

/** Removes a file stored under public/ (catalog assets use bucket "public"). */
export async function removePublicMedia(assetPath: string): Promise<void> {
  const publicRoot = path.resolve(path.join(process.cwd(), "public"));
  const filePath = path.resolve(publicRoot, assetPath);
  if (filePath !== publicRoot && !filePath.startsWith(`${publicRoot}${path.sep}`)) {
    return;
  }
  try {
    await unlink(filePath);
  } catch {
    // file already gone — metadata removal proceeds anyway
  }
}
