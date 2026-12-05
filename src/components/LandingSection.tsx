import React from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';

interface LandingSectionProps {
  lang: 'en' | 'hi';
  onGoToFarmer: () => void;
  onGoToBuyer: () => void;
  onGoToContracts: () => void;
}

export const LandingSection: React.FC<LandingSectionProps> = ({
  lang,
  onGoToFarmer,
  onGoToBuyer,
  onGoToContracts,
}) => {
  const isHi = lang === 'hi';

  return (
    <div className="space-y-0">
      {/* 1. Hero Section — Warm Off-White, Editorial Serif, Generous Whitespace */}
      <section className="py-10 sm:py-16 border-b border-[#E2DDD2]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs tracking-[0.12em] uppercase text-[#8C6D46] font-medium">
              {isHi
                ? 'बिहार के किसानों और FPO के लिए पारदर्शी फसल बाज़ार'
                : 'Bihar Crop Selling • Offline-First PWA'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-medium text-[#1A1D1B] leading-[1.15]">
              {isHi
                ? 'जांच से पहले ग्रेड का दाम तय करें, और हाथ में आने वाला शुद्ध पैसा देखें।'
                : 'Know what you will actually receive before you load the tractor.'}
            </h2>
            <p className="text-base sm:text-lg text-[#5A5E59] max-w-xl leading-relaxed">
              {isHi
                ? 'खरीदार जांच से पहले ग्रेड A, B और फ्लोर दाम तय करते हैं। भाड़ा, मंडी शुल्क और देरी की कटौती के बाद हर ऑफ़र की सीधी तुलना करें।'
                : 'Compare buyer offers by net payout after transport, mandi fees, and payment delay — with Grade A, Grade B, and floor prices locked before inspection.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={onGoToFarmer}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white px-6 py-3.5 text-sm font-medium transition cursor-pointer"
              >
                {isHi ? 'फसल बेचें और शुद्ध ऑफ़र देखें' : 'Compare Net Offers (Farmer / FPO)'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoToBuyer}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-[#143D2B] text-[#143D2B] hover:bg-[#F2EFE7] px-6 py-3.5 text-sm font-medium transition cursor-pointer"
              >
                {isHi ? 'खरीदार ग्रेड दाम प्रकाशित करें' : 'Publish Buyer Grade Prices'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <figure className="overflow-hidden rounded-md border border-[#E2DDD2] bg-[#F2EFE7]">
              <img
                src="/hero-field.svg"
                alt="Minimalist illustration of Bihar paddy fields and grain harvest"
                className="w-full h-auto block"
              />
              <figcaption className="px-4 py-2.5 text-xs text-[#5A5E59] border-t border-[#E2DDD2]">
                {isHi
                  ? 'ऑफ़लाइन-प्रथम: बिना इंटरनेट के भी लिस्टिंग और शुद्ध भुगतान गणना काम करती है।'
                  : 'Designed for basic Android phones and patchy rural connectivity.'}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 2. How It Works — Alternating Tinted Band, Clean 3-Column Typographic Layout */}
      <section className="py-12 sm:py-16 bg-[#F2EFE7] -mx-4 px-4 sm:-mx-6 sm:px-6 border-b border-[#E2DDD2]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-10">
            <p className="text-xs tracking-[0.12em] uppercase text-[#8C6D46] font-medium mb-2">
              {isHi ? 'तीन सरल चरण' : 'How It Works'}
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1B]">
              {isHi
                ? 'कोई अनदेखी कटौती नहीं। जांच के बाद कोई मोलभाव नहीं।'
                : 'No hidden deductions. No renegotiation after the trip.'}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#E2DDD2] pt-8">
            <div className="space-y-2">
              <span className="font-editorial text-2xl text-[#143D2B]">01</span>
              <h4 className="text-base font-medium text-[#1A1D1B]">
                {isHi ? 'जांच से पहले ग्रेड दाम लॉक' : 'Buyers lock grade prices upfront'}
              </h4>
              <p className="text-sm text-[#5A5E59] leading-relaxed">
                {isHi
                  ? 'खरीदार ग्रेड A, ग्रेड B और न्यूनतम फ्लोर नियम पहले ही प्रकाशित करते हैं।'
                  : 'Every buyer publishes Grade A, Grade B, and a Floor rule before sampling or farm visit.'}
              </p>
            </div>
            <div className="space-y-2">
              <span className="font-editorial text-2xl text-[#143D2B]">02</span>
              <h4 className="text-base font-medium text-[#1A1D1B]">
                {isHi ? 'शुद्ध भुगतान की सीधी तुलना' : 'Offers ranked by net payout'}
              </h4>
              <p className="text-sm text-[#5A5E59] leading-relaxed">
                {isHi
                  ? 'दूरी का भाड़ा, मंडी शुल्क और भुगतान देरी घटाकर असल में मिलने वाला दाम दिखाया जाता है।'
                  : 'Distance transport, mandi fees, and credit-delay costs are deducted so you see actual cash in hand.'}
              </p>
            </div>
            <div className="space-y-2">
              <span className="font-editorial text-2xl text-[#143D2B]">03</span>
              <h4 className="text-base font-medium text-[#1A1D1B]">
                {isHi ? 'जांच, स्वीकार या विवाद रिकॉर्ड' : 'Inspect, accept, or dispute'}
              </h4>
              <p className="text-sm text-[#5A5E59] leading-relaxed">
                {isHi
                  ? 'जांचा गया ग्रेड दर्ज होते ही दाम अपने-आप तय होता है। सहमति पर ही फ़ोन नंबर दिखता है।'
                  : 'The recorded grade sets the price automatically. Phone numbers unlock only after both sides agree.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Live Net-Payout vs Headline Preview — Clean Editorial Table */}
      <section className="py-12 sm:py-16 border-b border-[#E2DDD2]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs tracking-[0.12em] uppercase text-[#8C6D46] font-medium">
              {isHi ? 'उदाहरण तुलना (सीडेड डेटा)' : 'Sample Comparison (Seeded Demo)'}
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1B]">
              {isHi
                ? 'सबसे ऊंचा घोषित दाम हमेशा सबसे ज़्यादा पैसा नहीं देता।'
                : 'The highest headline price rarely leaves the most in hand.'}
            </h3>
            <p className="text-sm text-[#5A5E59] leading-relaxed">
              {isHi
                ? 'नालंदा FPO (100 क्विंटल धान) के लिए दूरी और शुल्क जोड़ने पर पास की मिल ₹152/क्विंटल ज़्यादा शुद्ध भुगतान देती है।'
                : 'For 100 Q Paddy in Nalanda, a nearby rice mill paying ₹2,320 with immediate UPI nets ₹152/Q more than a distant mandi quoting ₹2,380.'}
            </p>
            <button
              type="button"
              onClick={onGoToFarmer}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B] underline underline-offset-4 hover:text-[#0E2C1F] pt-1 cursor-pointer"
            >
              {isHi ? 'लाइव कैलकुलेटर खोलें' : 'Open interactive net-payout calculator'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#1A1D1B] text-xs uppercase tracking-wider text-[#5A5E59]">
                  <th className="py-3 pr-4 font-medium">Buyer (Sample)</th>
                  <th className="py-3 px-3 font-medium">Headline</th>
                  <th className="py-3 px-3 font-medium">Deductions</th>
                  <th className="py-3 pl-3 font-medium text-right">Net in Hand</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD2]">
                <tr className="bg-[#143D2B]/[0.04]">
                  <td className="py-3.5 pr-4 font-medium text-[#1A1D1B]">
                    Nalanda Agro Rice Mill
                    <span className="block text-xs text-[#5A5E59] font-normal">
                      8 km • Immediate UPI • 0% fee
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#5A5E59]">₹2,320/Q</td>
                  <td className="py-3.5 px-3 text-[#8C6D46]">-₹20/Q</td>
                  <td className="py-3.5 pl-3 text-right font-semibold text-[#143D2B]">
                    ₹2,300/Q (#1)
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-medium text-[#1A1D1B]">
                    Bihar Sharif Bulk Trader
                    <span className="block text-xs text-[#5A5E59] font-normal">
                      18 km • 7-Day Credit • 1% fee
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#5A5E59]">₹2,290/Q</td>
                  <td className="py-3.5 px-3 text-[#8C6D46]">-₹102/Q</td>
                  <td className="py-3.5 pl-3 text-right font-medium text-[#1A1D1B]">
                    ₹2,188/Q (#2)
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-medium text-[#1A1D1B]">
                    Patna Private Mandi
                    <span className="block text-xs text-[#5A5E59] font-normal">
                      45 km • 15-Day Credit • 2% fee
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#5A5E59]">₹2,380/Q</td>
                  <td className="py-3.5 px-3 text-[#8C6D46]">-₹232/Q</td>
                  <td className="py-3.5 pl-3 text-right font-medium text-[#5A5E59]">
                    ₹2,148/Q (#3)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Trust & Transparency Section */}
      <section className="py-12 sm:py-14">
        <div className="max-w-4xl">
          <div className="flex items-center gap-2 text-xs tracking-[0.12em] uppercase text-[#8C6D46] font-medium mb-2">
            <ShieldCheck className="w-4 h-4 text-[#143D2B]" />
            {isHi ? 'विश्वास और पारदर्शिता' : 'Trust & Transparency'}
          </div>
          <h3 className="font-editorial text-2xl font-medium text-[#1A1D1B] mb-6">
            {isHi
              ? 'स्पष्ट सीमाएँ, मानव निर्णय और सुरक्षित संपर्क।'
              : 'Clear boundaries, human decisions, and honest data labels.'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4 text-sm text-[#5A5E59]">
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#143D2B] shrink-0 mt-1" />
              <span>
                <strong className="text-[#1A1D1B] font-medium">AI assists, humans decide:</strong>{' '}
                Photo pre-grading is strictly an unverified estimate. Physical inspection and
                seller acceptance set the outcome.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#143D2B] shrink-0 mt-1" />
              <span>
                <strong className="text-[#1A1D1B] font-medium">Seeded data labelled:</strong>{' '}
                Reference MSP and Bihar market ranges carry explicit sources, dates, and sample
                badges.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#143D2B] shrink-0 mt-1" />
              <span>
                <strong className="text-[#1A1D1B] font-medium">Phone numbers gated:</strong>{' '}
                Contact details stay masked until both parties agree on the inspected contract.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#143D2B] shrink-0 mt-1" />
              <span>
                <strong className="text-[#1A1D1B] font-medium">KVK agronomy notice:</strong>{' '}
                Storage or drying guidance always directs farmers to consult their local KVK or
                agriculture officer.
              </span>
            </div>
          </div>
          <div className="pt-6">
            <button
              type="button"
              onClick={onGoToContracts}
              className="text-sm font-medium text-[#143D2B] underline underline-offset-4 hover:text-[#0E2C1F] cursor-pointer"
            >
              {isHi ? 'सक्रिय अनुबंध और जांच रिकॉर्ड देखें →' : 'Inspect saved deal records →'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
