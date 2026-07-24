import { NextResponse } from "next/server";

import { newId, store } from "@/lib/admin-store";
import { removeFile, saveImage } from "@/lib/media-storage";
import type { MediaItem } from "@/app/admin/_data";

/** GET /api/admin/media — media library, newest first. */
export async function GET() {
  return NextResponse.json(
    [...store().media].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
  );
}

/** POST /api/admin/media — multipart upload, field `file`. Returns the new item. */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }
  const id = newId("md");
  // Magic-byte validation inside saveImage — file.type is client-controlled.
  const saved = await saveImage(id, file);
  if (!saved) {
    return NextResponse.json(
      { error: "images only (png / jpeg / webp / gif)" },
      { status: 415 },
    );
  }
  const item: MediaItem = {
    id,
    name: file.name,
    url: saved.url,
    type: saved.mime,
    size: file.size,
    source: "upload",
    // TODO(auth): use the signed-in admin once real auth lands.
    by: "Anon Suphatphon",
    uploadedAt: new Date().toISOString().slice(0, 10),
  };
  store().media.unshift(item);
  return NextResponse.json(item, { status: 201 });
}

/** DELETE /api/admin/media — bulk delete, body: { ids: string[] }. Catalog items are kept. */
export async function DELETE(req: Request) {
  const { ids } = await req.json();
  const wanted = new Set<string>(ids ?? []);
  const s = store();
  const removable = s.media.filter(
    (m) => wanted.has(m.id) && m.source === "upload",
  );
  await Promise.all(removable.map((m) => removeFile(m.url)));
  const removedIds = new Set(removable.map((m) => m.id));
  s.media = s.media.filter((m) => !removedIds.has(m.id));
  return NextResponse.json({ ok: true, removed: removable.length });
}
