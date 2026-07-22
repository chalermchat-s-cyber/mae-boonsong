import { PageHead } from "@/components/admin/AdminShell";
import { SUBSCRIPTION_INTERVALS } from "../../products-data";

function Field({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-stone">{label}</span>
      <div className="flex items-center gap-2">
        <input
          defaultValue={value}
          className="h-9 w-full rounded-md border border-carbon/15 bg-bone px-3 text-sm outline-none focus:border-rust/50"
        />
        {suffix && <span className="shrink-0 text-sm text-stone">{suffix}</span>}
      </div>
    </label>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-carbon/10 bg-paper p-5">
      <p className="eyebrow mb-4 text-stone">{title}</p>
      {children}
    </div>
  );
}

export default function AdminSettings() {
  return (
    <>
      <PageHead
        eyebrow="Configuration"
        title="ตั้งค่าร้าน"
        action={
          <button className="rounded-md bg-carbon px-4 py-2 text-sm font-medium text-bone transition-colors hover:bg-carbon/90">
            บันทึก
          </button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="ข้อมูลร้าน">
          <div className="space-y-4">
            <Field label="ชื่อร้าน" value="PETTO" />
            <Field label="อีเมลติดต่อ" value="hello@petto.uplifttech.dev" />
            <Field label="เบอร์โทร" value="093-130-4223" />
          </div>
        </Card>

        <Card title="การจัดส่ง">
          <div className="space-y-4">
            <Field label="ค่าส่งมาตรฐาน" value="60" suffix="บาท" />
            <Field label="ส่งฟรีเมื่อยอดเกิน" value="1000" suffix="บาท" />
            <Field label="ระยะเวลาจัดส่ง" value="1–2" suffix="วัน" />
          </div>
        </Card>

        <Card title="ส่วนลดสมาชิกรายรอบ">
          <div className="space-y-2">
            {SUBSCRIPTION_INTERVALS.filter((s) => s.discount > 0).map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-md bg-bone px-3 py-2.5 text-sm">
                <span className="text-carbon">{s.th}</span>
                <span className="font-medium text-rust">ลด {Math.round(s.discount * 100)}%</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="การชำระเงิน">
          <div className="space-y-2 text-sm">
            {["บัตรเครดิต/เดบิต", "พร้อมเพย์ / QR", "ตัดบัตรอัตโนมัติ (รายรอบ)"].map((m) => (
              <label key={m} className="flex items-center justify-between rounded-md bg-bone px-3 py-2.5">
                <span className="text-carbon">{m}</span>
                <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-rust">
                  <span className="absolute right-0.5 size-4 rounded-full bg-bone" />
                </span>
              </label>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
