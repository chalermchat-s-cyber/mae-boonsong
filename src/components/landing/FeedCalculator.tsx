"use client";

import { useMemo, useState } from "react";

const THB = new Intl.NumberFormat("th-TH");

// Daily kcal ≈ 95 × BW^0.75 for adult maintenance (NRC 2006). At ~3.6 kcal/g
// kibble, daily grams ≈ 26 × BW^0.75. We round to nearest 5g.
function dailyGrams(weightKg: number, activity: number, lifeStage: number) {
  const base = 26 * Math.pow(weightKg, 0.75);
  const adjusted = base * activity * lifeStage;
  return Math.round(adjusted / 5) * 5;
}

type Recommend = {
  size: "1kg" | "3kg" | "8kg";
  daysSupply: number;
  bagsPerMonth: number;
};

function recommendBag(dailyG: number): Recommend {
  const monthlyKg = (dailyG * 30.4) / 1000;
  if (monthlyKg <= 1.2) {
    return {
      size: "1kg",
      daysSupply: Math.round(1000 / dailyG),
      bagsPerMonth: +(monthlyKg / 1).toFixed(1),
    };
  }
  if (monthlyKg <= 3.6) {
    return {
      size: "3kg",
      daysSupply: Math.round(3000 / dailyG),
      bagsPerMonth: +(monthlyKg / 3).toFixed(1),
    };
  }
  return {
    size: "8kg",
    daysSupply: Math.round(8000 / dailyG),
    bagsPerMonth: +(monthlyKg / 8).toFixed(2),
  };
}

const ACTIVITY = [
  { id: 0.85, label: "Low", th: "นั่งบ้านเฉยๆ" },
  { id: 1.0, label: "Normal", th: "เดินทุกวัน" },
  { id: 1.2, label: "Active", th: "วิ่ง / ทำงาน" },
];

const LIFE = [
  { id: 1.8, label: "Puppy", th: "ลูกหมา" },
  { id: 1.0, label: "Adult", th: "วัยทำงาน" },
  { id: 0.88, label: "Senior", th: "วัยอาวุโส" },
];

export function FeedCalculator() {
  const [weight, setWeight] = useState<number>(15);
  const [activity, setActivity] = useState<number>(1.0);
  const [life, setLife] = useState<number>(1.0);

  const result = useMemo(() => {
    const daily = dailyGrams(weight, activity, life);
    const rec = recommendBag(daily);
    const monthlyG = daily * 30.4;
    return {
      daily,
      rec,
      monthlyG,
      monthlyKg: +(monthlyG / 1000).toFixed(1),
      // Estimate monthly cost at average ฿320/kg
      monthlyCost: Math.round((monthlyG / 1000) * 320 * 0.88), // sub discount
    };
  }, [weight, activity, life]);

  return (
    <section
      id="feed-calc"
      className="relative bg-paper border-y border-carbon/10"
    >
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 py-24 md:py-32">
        <header className="mb-16 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-7">
            <p className="label mb-5">Feed calculator · คำนวณอาหาร</p>
            <h2 className="display text-[clamp(2.25rem,5vw,4rem)] text-carbon">
              How much does
              <br />
              <span className="text-rust">your dog eat?</span>
            </h2>
          </div>
          <p className="md:col-span-4 md:col-start-9 font-thai text-sm md:text-base text-carbon/65 leading-relaxed self-end">
            ใส่ขนาดหมา ระดับกิจกรรม วัย — เราจะคำนวณกรัมต่อวัน ถุงที่เหมาะ
            และค่าใช้จ่ายต่อเดือนให้ทันที
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          {/* INPUTS */}
          <div className="lg:col-span-7 space-y-10">
            {/* Weight slider */}
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <label
                  htmlFor="weight"
                  className="font-mono text-[11px] tracking-[0.3em] uppercase text-carbon/55"
                >
                  Dog weight · น้ำหนักหมา
                </label>
                <span className="display text-3xl text-carbon tabular-nums">
                  {weight} <span className="text-base font-normal text-carbon/45">kg</span>
                </span>
              </div>
              <input
                id="weight"
                type="range"
                min="2"
                max="50"
                step="1"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full h-px bg-carbon/15 appearance-none cursor-pointer accent-rust"
              />
              <div className="flex justify-between text-[10px] font-mono text-carbon/35 mt-2">
                <span>2 kg</span>
                <span>15 kg</span>
                <span>30 kg</span>
                <span>50 kg</span>
              </div>
            </div>

            {/* Activity */}
            <div>
              <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-carbon/55 mb-3">
                Activity level · ระดับกิจกรรม
              </p>
              <div className="grid grid-cols-3 gap-3">
                {ACTIVITY.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setActivity(a.id)}
                    className={`btn-tactile py-3 px-4 border text-left transition-colors ${
                      activity === a.id
                        ? "border-carbon bg-carbon text-bone"
                        : "border-carbon/15 text-carbon/70 hover:border-carbon/40 hover:text-carbon"
                    }`}
                  >
                    <span className="block font-medium">{a.label}</span>
                    <span
                      className={`block font-thai text-[11px] mt-0.5 ${
                        activity === a.id ? "text-bone/65" : "text-carbon/45"
                      }`}
                    >
                      {a.th}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Life stage */}
            <div>
              <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-carbon/55 mb-3">
                Life stage · วัย
              </p>
              <div className="grid grid-cols-3 gap-3">
                {LIFE.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLife(l.id)}
                    className={`btn-tactile py-3 px-4 border text-left transition-colors ${
                      life === l.id
                        ? "border-carbon bg-carbon text-bone"
                        : "border-carbon/15 text-carbon/70 hover:border-carbon/40 hover:text-carbon"
                    }`}
                  >
                    <span className="block font-medium">{l.label}</span>
                    <span
                      className={`block font-thai text-[11px] mt-0.5 ${
                        life === l.id ? "text-bone/65" : "text-carbon/45"
                      }`}
                    >
                      {l.th}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RESULT */}
          <aside className="lg:col-span-5 self-start">
            <div className="border-t border-rust pt-8">
              <p className="font-mono text-[10px] tracking-[0.35em] uppercase text-rust mb-6">
                Daily ration · ปริมาณต่อวัน
              </p>
              <p className="display text-[clamp(4rem,9vw,8rem)] text-carbon leading-none tabular-nums">
                {result.daily}
                <span className="text-2xl font-normal text-carbon/50 ml-2">
                  g / day
                </span>
              </p>
              <p className="font-thai text-sm text-carbon/55 mt-4">
                แบ่งเป็นสองมื้อ เช้า-เย็น มื้อละ ~{Math.round(result.daily / 2)} กรัม
              </p>

              <dl className="mt-10 divide-y divide-carbon/10 border-y border-carbon/10">
                {[
                  {
                    k: "Monthly consumption",
                    v: `${result.monthlyKg} kg`,
                  },
                  {
                    k: "Recommended bag",
                    v: result.rec.size.toUpperCase(),
                  },
                  {
                    k: "Days per bag",
                    v: `${result.rec.daysSupply} days`,
                  },
                  {
                    k: "Bags per month",
                    v: result.rec.bagsPerMonth.toString(),
                  },
                  {
                    k: "Est. monthly cost",
                    v: `฿${THB.format(result.monthlyCost)} / mo`,
                  },
                ].map((s) => (
                  <div
                    key={s.k}
                    className="flex items-baseline justify-between py-3.5"
                  >
                    <dt className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/50">
                      {s.k}
                    </dt>
                    <dd className="text-sm text-carbon tabular-nums font-medium">
                      {s.v}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="font-thai text-[11px] text-carbon/45 mt-6 leading-relaxed">
                * ค่าคำนวณจากสูตร NRC 2006 (95 × น้ำหนัก^0.75) — เป็นแนวทาง
                ปรึกษาสัตวแพทย์สำหรับโรคประจำตัว
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
