import type { AtelierContent } from "@/app/admin/_data";

/** เนื้อหาแก้ได้จากหลังบ้าน (ตั้งค่า → หน้าร้าน) — ส่งเข้ามาจาก page.tsx */
export function Atelier({ content }: { content: AtelierContent }) {
  const headlineLines = content.headline.split("\n");
  return (
    <section
      id="atelier"
      className="relative bg-paper text-carbon border-t border-carbon/10"
    >
      <div className="max-w-[1400px] mx-auto px-6 md:px-16 py-24 md:py-32 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16">
        <header className="md:col-span-5">
          <p className="label mb-5">{content.eyebrow}</p>
          <h2 className="display text-[clamp(2.25rem,5vw,4rem)] text-carbon">
            {headlineLines.map((line, i) => (
              <span
                key={`${line}-${i}`}
                className={i === 1 ? "text-rust" : undefined}
              >
                {line}
                {i < headlineLines.length - 1 && <br />}
              </span>
            ))}
          </h2>
          <p className="font-thai text-sm text-carbon/55 leading-relaxed mt-8 max-w-md">
            {content.intro}
          </p>
        </header>

        <div className="md:col-span-6 md:col-start-7 space-y-6 text-carbon/75 leading-relaxed">
          {content.paragraphs.map((p, i) => (
            <p key={i} className="font-thai text-base md:text-lg">
              {p}
            </p>
          ))}

          <dl className="grid grid-cols-3 gap-6 border-t border-carbon/10 pt-8 mt-12">
            {content.stats.map((s) => (
              <div key={s.k} className="border-l-2 border-rust pl-5">
                <dt className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/40 mb-1">
                  {s.k}
                </dt>
                <dd className="display text-3xl text-carbon">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
