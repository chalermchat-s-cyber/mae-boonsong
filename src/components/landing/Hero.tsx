import Image from "next/image";
import { Fish, Gift, MapPin, Truck } from "lucide-react";

const HERO_IMAGE = "/img/hero/hero-visual.jpg";

const FEATURES = [
  { icon: Fish, title: "อาหารทะเลแปรรูป", detail: "คุณภาพดี" },
  { icon: Gift, title: "ของฝากขึ้นชื่อ", detail: "จากหนองมน" },
  { icon: Truck, title: "แพ็กอย่างดี", detail: "ส่งทั่วไทย" },
] as const;

/** Storefront hero — matches Mae Boonsong / Talat Nong Mon brand mockup. */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-x-hidden bg-background pt-28 pb-0 md:pt-32 lg:pt-36"
    >
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-10 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-8 xl:gap-12">
          {/* ── Left ── */}
          <div className="min-w-0 lg:max-w-xl lg:py-4 xl:max-w-none">
            <div className="inline-flex items-center gap-2 rounded-full border border-rust/30 bg-paper px-4 py-2 shadow-[0_1px_0_oklch(0_0_0/0.04)]">
              <MapPin
                className="size-3.5 shrink-0 text-rust"
                strokeWidth={1.75}
                aria-hidden
              />
              <span className="font-thai text-[11px] text-carbon/75 md:text-xs">
                ของฝากจากตลาดหนองมน · ชลบุรี
              </span>
              <SquidIcon className="size-4 shrink-0 text-rust/80" />
            </div>

            <h1
              id="hero-heading"
              className="display mt-7 text-[clamp(3.5rem,10.5vw,7.25rem)] leading-[0.9] text-carbon md:mt-8"
            >
              <span className="block">แม่</span>
              <span className="mt-0.5 block text-rust md:mt-1">บุญส่ง</span>
            </h1>

            <p className="font-thai mt-6 text-[1.0625rem] font-medium leading-snug text-carbon/90 md:mt-7 md:text-lg">
              ของฝากจากตลาดหนองมน
              <br />
              รวมอาหารทะเลแปรรูปและของดีจากชลบุรี
            </p>

            <p className="font-thai mt-3 text-sm italic leading-relaxed text-rust/90 md:text-[15px]">
              “เลือกของอร่อย ส่งตรงจากแหล่งของฝาก ถึงบ้านคุณ”
            </p>

            <ul className="mt-10 grid grid-cols-3 gap-4 border-t border-carbon/8 pt-8 md:mt-10 md:gap-6">
              {FEATURES.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="text-center sm:text-left">
                  <span className="mx-auto grid size-10 place-items-center rounded-full border border-carbon/10 bg-paper text-rust sm:mx-0">
                    <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
                  </span>
                  <p className="font-thai mt-2.5 text-[11px] font-medium leading-tight text-carbon md:text-xs">
                    {title}
                  </p>
                  <p className="font-thai mt-0.5 text-[10px] leading-tight text-carbon/45 md:text-[11px]">
                    {detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Right: lifestyle visual from project asset ── */}
          <div className="relative min-w-0">
            <p
              className="pointer-events-none absolute left-2 top-2 z-10 font-thai text-lg italic text-rust/85 md:left-4 md:top-4 md:text-xl lg:text-2xl"
              aria-hidden
            >
              ของฝากดีๆ จากหนองมน
            </p>
            <figure className="relative aspect-[4/3.4] w-full overflow-hidden bg-paper sm:aspect-[5/4] lg:aspect-[4/3.6]">
              <Image
                src={HERO_IMAGE}
                alt="ของฝากจากตลาดหนองมน อาหารทะเลแปรรูปจากชลบุรี"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
                priority
              />
            </figure>
          </div>
        </div>
      </div>

      {/* Bottom brand bar */}
      <div className="relative mt-10 border-y border-carbon/10 py-4 md:mt-14 md:py-5">
        <WaveMark className="absolute left-4 top-1/2 hidden -translate-y-1/2 text-carbon/20 md:left-8 lg:block" />
        <WaveMark
          className="absolute right-4 top-1/2 hidden -translate-y-1/2 scale-x-[-1] text-carbon/20 md:right-8 lg:block"
          aria-hidden
        />
        <p className="text-center font-mono text-[9px] tracking-[0.38em] text-carbon/45 uppercase md:text-[10px]">
          Mae Boonsong · Talat Nong Mon · Chon Buri · Made in Thailand
        </p>
      </div>
    </section>
  );
}

function SquidIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3c-2 0-3.5 1.5-3.5 3.5S10 10 12 10s3.5-1.5 3.5-3.5S14 3 12 3z" />
      <path d="M8.5 10.5 7 20M12 10v9.5M15.5 10.5 17 20M10 14h4" />
    </svg>
  );
}

function WaveMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 16"
      className={className ?? "h-3 w-12"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden
    >
      <path d="M0 8 Q6 4 12 8 T24 8 T36 8 T48 8" />
      <path d="M0 12 Q6 8 12 12 T24 12 T36 12 T48 12" opacity="0.5" />
    </svg>
  );
}

