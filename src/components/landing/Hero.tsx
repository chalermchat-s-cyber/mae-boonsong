import Image from "next/image";
import Link from "next/link";

export function Hero() {
  return (
    <section
      id="top"
      className="relative bg-background pt-32 md:pt-44 pb-20 md:pb-28"
    >
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-end">
        {/* LEFT — copy */}
        <div className="md:col-span-7">
          <p className="label mb-8">
            Bangkok dog-food atelier · ทองหล่อ
          </p>
          <h1 className="display text-[clamp(3.5rem,10vw,9rem)] text-carbon">
            For the
            <br />
            <span className="text-rust">long walk.</span>
          </h1>
          <p className="font-thai mt-10 text-base md:text-lg text-carbon/70 leading-relaxed max-w-md">
            อาหารหมาคู่ใจสำหรับคนเดินวันละชั่วโมง สูตรเดียวที่หมาจริงๆ
            กินได้ทุกตัว ส่งจากอาเตเลียที่ทองหล่อ — สมัครรับเป็นรอบ
            ลดทันที 12%
          </p>

          {/* CTA row */}
          <div className="mt-12 flex flex-wrap items-center gap-6">
            <Link
              href="#shop"
              className="btn-tactile inline-flex items-center gap-3 px-7 py-4 bg-carbon text-bone font-mono text-[11px] tracking-[0.3em] uppercase hover:bg-rust transition-colors"
            >
              Shop the eight
              <ArrowEast className="w-3 h-3" />
            </Link>
            <Link
              href="#feed-calc"
              className="font-mono text-[11px] tracking-[0.3em] uppercase text-carbon/60 hover:text-rust transition-colors"
            >
              Feed calculator →
            </Link>
          </div>

          {/* Atelier facts */}
          <dl className="mt-16 grid grid-cols-3 gap-6 border-t border-carbon/10 pt-8 max-w-md">
            {[
              { k: "Products", v: "08" },
              { k: "Subscribers", v: "3.2k" },
              { k: "Ships in", v: "1–2 d" },
            ].map((s) => (
              <div key={s.k}>
                <dt className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/40 mb-1">
                  {s.k}
                </dt>
                <dd className="display text-3xl text-carbon">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* RIGHT — hero product */}
        <div className="md:col-span-5 md:col-start-8 relative">
          <figure className="relative aspect-square w-full max-w-md md:max-w-none md:ml-auto md:mr-0 bg-paper border border-carbon/8">
            <Image
              src="/img/products/highland-lamb-kibble.png"
              alt="PETTO Highland Lamb Kibble — hero product"
              fill
              sizes="(max-width: 768px) 100vw, 40vw"
              className="object-cover"
              priority
            />
            {/* Editorial caption strip — print-magazine bottom band */}
            <figcaption className="absolute inset-x-0 bottom-0 flex items-baseline justify-between px-4 py-3 bg-carbon text-bone font-mono text-[10px] tracking-[0.3em] uppercase">
              <span>Bestseller</span>
              <span>No. 01 · Highland Lamb</span>
            </figcaption>
          </figure>
        </div>
      </div>

      {/* Trust marquee */}
      <div className="mt-24 md:mt-32 border-y border-carbon/10 py-6 overflow-hidden marquee-mask">
        <div className="flex items-center gap-12 whitespace-nowrap animate-marquee" style={{ ["--duration" as string]: "50s" }}>
          {[
            "Free Bangkok delivery over ฿800",
            "Vet-formulated, batch tested",
            "Lamb · Salmon · Beef · Duck · Venison",
            "Subscribe and save 12%",
            "Made in Thailand · Sourced globally",
            "Returns within 14 days",
          ]
            .concat([
              "Free Bangkok delivery over ฿800",
              "Vet-formulated, batch tested",
              "Lamb · Salmon · Beef · Duck · Venison",
              "Subscribe and save 12%",
              "Made in Thailand · Sourced globally",
              "Returns within 14 days",
            ])
            .map((t, i) => (
              <span
                key={i}
                className="font-mono text-[11px] tracking-[0.3em] uppercase text-carbon/65 flex items-center gap-12"
              >
                <span className="size-1.5 rounded-full bg-rust" />
                {t}
              </span>
            ))}
        </div>
      </div>
    </section>
  );
}

function ArrowEast({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="2" y1="8" x2="13" y2="8" />
      <polyline points="9 4, 13 8, 9 12" />
    </svg>
  );
}
