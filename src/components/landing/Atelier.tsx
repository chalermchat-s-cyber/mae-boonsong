export function Atelier() {
  return (
    <section
      id="atelier"
      className="relative bg-paper text-carbon border-t border-carbon/10"
    >
      <div className="max-w-[1400px] mx-auto px-6 md:px-16 py-24 md:py-32 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16">
        <header className="md:col-span-5">
          <p className="label mb-5">The atelier · เรื่องของเรา</p>
          <h2 className="display text-[clamp(2.25rem,5vw,4rem)] text-carbon">
            One room,
            <br />
            <span className="text-rust">one big window,</span>
            <br />
            twelve sacks.
          </h2>
          <p className="font-thai text-sm text-carbon/55 leading-relaxed mt-8 max-w-md">
            PETTO ก่อตั้งปี 2024 ในเช่าทาวน์เฮ้าส์เก่าสามชั้นย่านทองหล่อ
            ผู้ก่อตั้งสามคนคือสัตวแพทย์หนึ่ง นักเขียนหนึ่ง และเชฟอดีตที่หนึ่ง
            หิ้วถุงอาหารส่งเองทุกวันพุธในเขตวัฒนาและคลองเตย
          </p>
        </header>

        <div className="md:col-span-6 md:col-start-7 space-y-6 text-carbon/75 leading-relaxed">
          <p className="font-thai text-base md:text-lg">
            เราเริ่มจากปัญหาของหมาตัวเอง — รับอาหารถุงเดิมมาสามปีแล้วยังคันผิว
            ขนร่วง ท้องเสียเป็นพัก ๆ เปลี่ยนหลายยี่ห้อก็ยังไม่ดี เลยลองทำเอง
            ค่อย ๆ ทดลองสูตรเดือนละหนึ่งสูตร เริ่มจากเม็ดเนื้อแกะ
          </p>
          <p className="font-thai text-base md:text-lg">
            สามปีผ่านไป สูตรของเรามีแปดสูตร ขายผ่านอินสตาแกรมกับเว็บนี้
            ไม่เคยใส่ตามห้างไหน เพราะเราอยากรู้จักหมาทุกตัวที่กินอาหารเรา
            สมาชิกสามพันคนเศษ — บอกชื่อหมา เราจำได้
          </p>

          <dl className="grid grid-cols-3 gap-6 border-t border-carbon/10 pt-8 mt-12">
            {[
              { k: "Founded", v: "2024" },
              { k: "Recipes", v: "08" },
              { k: "Subscribers", v: "3.2k" },
            ].map((s) => (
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
