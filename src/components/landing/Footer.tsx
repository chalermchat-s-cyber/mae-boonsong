import type { StoreConfiguration } from "@/lib/store-configuration";

export function Footer({
  configuration,
}: {
  configuration: StoreConfiguration;
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative bg-carbon text-bone border-t border-bone/8">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-24 md:pt-32 pb-12">
        <div className="mb-20 md:mb-32">
          <h2 className="display text-[clamp(3rem,10vw,8rem)] leading-[0.9] text-bone/95 select-none">
            {configuration.store.name}
          </h2>
          <div className="rust-rule mt-6 max-w-2xl" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16">
          <div className="md:col-span-4">
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-rust mb-5">
              Atelier
            </p>
            <address className="not-italic mt-5 space-y-1 text-sm leading-relaxed">
              <p className="font-thai text-bone/75">
                352ถ.สุขุมวิท ต.แสนสุข
                <br />
                อ.เมือง จ.ชลบุรี 20130
              </p>
              <p className="text-bone/75 pt-3">
                {configuration.store.email}
                <br />
                {configuration.store.phone}
              </p>
            </address>
          </div>

          <div className="md:col-span-4 md:col-start-9">
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-rust mb-5">
              Delivery
            </p>
            <p className="mt-5 text-sm text-bone/70 leading-relaxed">
              Bangkok · {configuration.shipping.estimate} days
              <br />
              Up-country · 3–5 days
              <br />
              Cut-off · 18.00
            </p>
          </div>
        </div>

        <div className="mt-20 pt-8 border-t border-bone/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <p className="font-mono text-[11px] tracking-[0.2em] text-bone/55 uppercase">
            © {year} Uplift Technology Co., Ltd. · All rights reserved
          </p>
          <p className="font-mono text-[11px] tracking-[0.2em] text-bone/45 uppercase">
            Bangkok 10110 · Dog-food atelier
            {process.env.NEXT_PUBLIC_APP_VERSION
              ? ` · v${process.env.NEXT_PUBLIC_APP_VERSION}`
              : ""}
          </p>
        </div>
      </div>
    </footer>
  );
}
