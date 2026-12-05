import React from 'react';

export const ResearchTab: React.FC = () => {
  return (
    <div className="max-w-4xl space-y-10">
      <div className="border-b border-[#E2DDD2] pb-5">
        <p className="text-xs tracking-[0.12em] uppercase text-[#8C6D46] font-medium mb-2">
          Research Context &amp; Honest Limits
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#1A1D1B]">
          Why net-payout transparency and grade-locked pricing matter in Bihar.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <section className="space-y-2.5">
          <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
            1. Bihar APMC Repeal &amp; e-NAM Assaying
          </h3>
          <ul className="text-sm text-[#5A5E59] space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-[#1A1D1B] font-medium">APMC Repeal (2006):</strong> Studies
              (NCAER via <em>Down To Earth</em> &amp; <em>The Wire</em>; Carnegie Endowment; arXiv{' '}
              <code>2108.03912</code>) report weak private market infrastructure and local
              aggregators dominating smallholder sales.
            </li>
            <li>
              <strong className="text-[#1A1D1B] font-medium">e-NAM Assaying Gap:</strong>{' '}
              ICAR-NAARM (2020), <em>Ideas for India</em>, and IMPRI found slow manual assaying and
              credibility issues pushed high-quality sellers offline. A 2021 Rajya Sabha answer
              recorded no Bihar e-NAM integration proposal at that time.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
            2. Honest Competitor Comparison
          </h3>
          <p className="text-sm text-[#5A5E59] leading-relaxed">
            We do <strong className="text-[#1A1D1B] font-medium">not</strong> claim to be better
            overall than e-NAM, DeHaat, AgriBazaar, or Ninjacart. We have zero physical centres, no
            logistics fleet, and no payment escrow. Our narrow focus is{' '}
            <strong className="text-[#1A1D1B] font-medium">
              offline net-payout comparison and grade-locked pricing before inspection
            </strong>{' '}
            for Bihar FPOs and aggregators.
          </p>
        </section>

        <section className="space-y-2.5">
          <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
            3. AI Guardrails &amp; Limits
          </h3>
          <ul className="text-sm text-[#5A5E59] space-y-2 list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-[#1A1D1B] font-medium">AI assists, humans decide:</strong>{' '}
              Pre-grading is an unverified estimate with no field accuracy claims until tested on
              real Bihar grain photos. Moisture comes from a meter or farmer entry.
            </li>
            <li>
              <strong className="text-[#1A1D1B] font-medium">Seeded Data:</strong> Listings,
              offers, and MSP/market ranges are illustrative sample data.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
            4. Business Model &amp; Leakage Risk
          </h3>
          <p className="text-sm text-[#5A5E59] leading-relaxed">
            Farmer/FPO access is free; buyer-side fees are proposed on repeat-use value
            (inspection records, payment protection, logistics coordination) rather than
            introductions alone, reducing disintermediation risk.
          </p>
        </section>
      </div>

      <div className="border-t border-[#E2DDD2] pt-5 text-xs text-[#5A5E59]">
        <strong className="text-[#1A1D1B] font-medium">Agronomy Disclaimer:</strong> Storage,
        drying, or moisture guidance is informational only — consult your local KVK (Krishi Vigyan
        Kendra) or agriculture officer.
      </div>
    </div>
  );
};
