"use client";

import * as React from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";

import { PageHead } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * จัดการ taxonomy ของสินค้า — หมวดหมู่ และ ช่วงวัย — ที่หน้าเดียว
 * ทุกจุดในระบบ (ตาราง/filter สินค้า, stock, หน้าร้าน) ดึงจากชุดเดียวกันนี้
 * ลบไม่ได้ถ้ายังมีสินค้าใช้อยู่ (API ตอบ 409 พร้อมจำนวน)
 */

type Row = { id: string; values: string[]; isNew?: boolean };

function EditableListCard({
  title,
  description,
  endpoint,
  fields,
}: {
  title: string;
  description: string;
  /** เช่น /api/admin/categories */
  endpoint: string;
  /** field ที่แก้ได้ตามลำดับ เช่น [{key:"th",...},{key:"label",...}] */
  fields: { key: string; label: string; placeholder: string }[];
}) {
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const originalRef = React.useRef<Map<string, string[]>>(new Map());

  const load = React.useCallback(() => {
    void fetch(endpoint)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error ?? "โหลดข้อมูลไม่สำเร็จ");
        return body;
      })
      .then((data: Record<string, string>[]) => {
        const mapped = data.map((d) => ({
          id: d.id,
          values: fields.map((f) => d[f.key] ?? ""),
        }));
        originalRef.current = new Map(mapped.map((r) => [r.id, r.values]));
        setRows(mapped);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "โหลดข้อมูลไม่สำเร็จ");
        setRows([]);
      });
    // fields เป็น literal คงที่ต่อ instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);
  React.useEffect(() => {
    load();
  }, [load]);

  const update = (id: string, index: number, value: string) =>
    setRows((rs) =>
      rs
        ? rs.map((r) =>
            r.id === id
              ? { ...r, values: r.values.map((v, i) => (i === index ? value : v)) }
              : r,
          )
        : rs,
    );

  const addRow = () =>
    setRows((rs) =>
      rs
        ? [...rs, { id: `new-${rs.length + 1}`, values: fields.map(() => ""), isNew: true }]
        : rs,
    );

  const removeRow = async (row: Row) => {
    setError(null);
    if (row.isNew) {
      setRows((rs) => (rs ? rs.filter((r) => r.id !== row.id) : rs));
      return;
    }
    const res = await fetch(`${endpoint}/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "ลบไม่สำเร็จ");
      return;
    }
    load();
  };

  const save = async () => {
    if (!rows) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      for (const row of rows) {
        if (row.values.some((v) => !v.trim())) {
          throw new Error("กรุณากรอกข้อมูลให้ครบทุกช่อง");
        }
        const payload = Object.fromEntries(
          fields.map((f, i) => [f.key, row.values[i]]),
        );
        let response: Response | null = null;
        if (row.isNew) {
          response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        } else {
          const original = originalRef.current.get(row.id);
          if (original && original.join("\0") !== row.values.join("\0")) {
            response = await fetch(`${endpoint}/${row.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
          }
        }
        if (response && !response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.error ?? "บันทึกไม่สำเร็จ");
        }
      }
      setSaved(true);
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg border border-carbon/10 bg-paper p-5">
      <p className="eyebrow mb-1 text-stone">{title}</p>
      <p className="mb-4 text-xs text-stone">{description}</p>

      {rows == null ? (
        <Skeleton className="h-28 w-full rounded-md" />
      ) : (
        <div className="space-y-2">
          <div
            className="grid items-center gap-2 px-1 text-xs text-stone"
            style={{
              gridTemplateColumns: `repeat(${fields.length}, 1fr) 2rem`,
            }}
          >
            {fields.map((f) => (
              <span key={f.key}>{f.label}</span>
            ))}
            <span />
          </div>
          {rows.map((row) => (
            <div
              key={row.id}
              className="grid items-center gap-2"
              style={{
                gridTemplateColumns: `repeat(${fields.length}, 1fr) 2rem`,
              }}
            >
              {fields.map((f, i) => (
                <Input
                  key={f.key}
                  aria-label={f.label}
                  value={row.values[i]}
                  placeholder={f.placeholder}
                  onChange={(e) => update(row.id, i, e.target.value)}
                />
              ))}
              <button
                type="button"
                title="ลบ"
                aria-label="ลบ"
                onClick={() => void removeRow(row)}
                className="grid size-8 place-items-center rounded-md text-stone transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          ))}
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex items-center justify-between gap-3 pt-1">
            <Button type="button" size="sm" variant="outline" onClick={addRow}>
              <Plus className="size-4" aria-hidden /> เพิ่มรายการ
            </Button>
            <span className="flex items-center gap-3">
              {saved && !saving && (
                <span className="inline-flex items-center gap-1 text-xs text-stone">
                  <Check className="size-3.5 text-rust" aria-hidden /> บันทึกแล้ว
                </span>
              )}
              <Button type="button" size="sm" onClick={save} disabled={saving}>
                {saving && (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                )}
                บันทึก
              </Button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminTaxonomy() {
  return (
    <>
      <PageHead eyebrow="Catalogue" title="หมวดหมู่ & ช่วงวัย" />
      <div className="grid gap-4 lg:grid-cols-2">
        <EditableListCard
          title="หมวดหมู่สินค้า"
          description="ใช้กับตารางสินค้า ตัวกรอง และปุ่มหมวดบนหน้าร้าน — ลบได้เมื่อไม่มีสินค้าใช้"
          endpoint="/api/admin/categories"
          fields={[
            { key: "th", label: "ชื่อหมวด (ไทย)", placeholder: "เช่น อาหารเม็ด" },
            { key: "label", label: "ชื่อหมวด (EN)", placeholder: "e.g. Kibble" },
          ]}
        />
        <EditableListCard
          title="ช่วงวัย"
          description="ใช้กับฟอร์มสินค้าและตัวกรอง — ลบได้เมื่อไม่มีสินค้าใช้"
          endpoint="/api/admin/life-stages"
          fields={[
            { key: "th", label: "ชื่อช่วงวัย (ไทย)", placeholder: "เช่น โตเต็มวัย" },
          ]}
        />
      </div>
    </>
  );
}
