import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';

interface LandingSectionProps {
  lang: 'en' | 'hi';
  onGoToFarmer: () => void;
  onGoToBuyer: () => void;
  onGoToContracts: () => void;
  onGoToResearch: () => void;
}

export const LandingSection: React.FC<LandingSectionProps> = ({
  lang,
  onGoToFarmer,
  onGoToBuyer,
  onGoToContracts,
  onGoToResearch,
}) => {
  const hi = lang === 'hi';

  const offers = [
    {
      name: 'Nalanda Agro Rice Mill',
      detail: hi ? '8 किमी · तुरंत UPI · शुल्क 0%' : '8 km · paid now · 0% fee',
      quoted: '₹2,320',
      cut: '₹20',
      net: '₹2,300',
      total: hi ? '100 क्विंटल पर ₹2,30,000' : '₹2,30,000 for 100 quintals',
      best: true,
    },
    {
      name: 'Bihar Sharif Bulk Trader',
      detail: hi ? '18 किमी · 7 दिन बाद · शुल्क 1%' : '18 km · paid in 7 days · 1% fee',
      quoted: '₹2,290',
      cut: '₹102',
      net: '₹2,188',
      total: hi ? '100 क्विंटल पर ₹2,18,800' : '₹2,18,800 for 100 quintals',
      best: false,
    },
    {
      name: 'Patna Private Mandi',
      detail: hi ? '45 किमी · 15 दिन बाद · शुल्क 2%' : '45 km · paid in 15 days · 2% fee',
      quoted: '₹2,380',
      cut: '₹232',
      net: '₹2,148',
      total: hi ? '100 क्विंटल पर ₹2,14,800' : '₹2,14,800 for 100 quintals',
      best: false,
    },
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="text-sm font-semibold text-[#8C6D46]">
          {hi ? 'बिहार के किसान और फसल खरीदारों के लिए' : 'For Bihar farmers and crop buyers'}
        </p>
        <h1 className="font-editorial text-[2rem] sm:text-5xl font-medium text-[#1A1D1B] leading-[1.15]">
          {hi
            ? 'बेचने से पहले जानें, आपकी फसल की असली कीमत हाथ में कितनी मिलेगी।'
            : 'Know what your crop is actually worth before you sell.'}
        </h1>
        <p className="text-lg text-[#3E433C] max-w-2xl">
          {hi
            ? 'ऊँचा लिखा दाम हमेशा ज़्यादा पैसा नहीं देता। भाड़ा, मंडी शुल्क और भुगतान की देरी काटकर असली दाम तुलना करें।'
            : 'The highest written price is often not the most cash. We subtract transport, mandi fee, and the cost of waiting to be paid.'}
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onGoToFarmer}
          className="text-left rounded-2xl bg-[#143D2B] text-white p-5 sm:p-6 min-h-36 cursor-pointer active:bg-[#0E2C1F]"
        >
          <span className="text-3xl" aria-hidden>
            🌾
          </span>
          <span className="mt-3 block text-2xl font-semibold">
            {hi ? 'मैं फसल बेचना चाहता हूँ' : 'I want to sell my crop'}
          </span>
          <span className="mt-1 block text-base text-[#D7E6DC]">
            {hi ? 'धान, गेहूँ या मक्का डालें और ऑफ़र देखें' : 'Post paddy, wheat, or maize and compare offers'}
          </span>
          <span className="mt-4 inline-flex items-center gap-1 text-base font-semibold">
            {hi ? 'बेचना शुरू करें' : 'Start selling'} <ArrowRight className="w-5 h-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={onGoToBuyer}
          className="text-left rounded-2xl bg-white border-2 border-[#143D2B] p-5 sm:p-6 min-h-36 cursor-pointer active:bg-[#F2EFE7]"
        >
          <span className="text-3xl" aria-hidden>
            🏪
          </span>
          <span className="mt-3 block text-2xl font-semibold text-[#143D2B]">
            {hi ? 'मैं फसल खरीदना चाहता हूँ' : 'I want to buy crops'}
          </span>
          <span className="mt-1 block text-base text-[#3E433C]">
            {hi
              ? 'जांच से पहले ग्रेड A, B और最低 दाम लिख दें'
              : 'Lock Grade A, Grade B, and your lowest price before the visit'}
          </span>
          <span className="mt-4 inline-flex items-center gap-1 text-base font-semibold text-[#143D2B]">
            {hi ? 'दाम लगाएँ' : 'Post my prices'} <ArrowRight className="w-5 h-5" />
          </span>
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            n: '1',
            title: hi ? 'दाम पहले लिखें' : 'Price is written first',
            body: hi
              ? 'खरीदार ग्रेड A, ग्रेड B और सबसे कम दाम जांच से पहले तय करता है। बाद में मोलभाव नहीं।'
              : 'The buyer sets Grade A, Grade B, and a floor price before anyone visits the grain.',
          },
          {
            n: '2',
            title: hi ? 'हाथ का पैसा देखें' : 'See cash in hand',
            body: hi
              ? 'दूरी का भाड़ा, मंडी शुल्क और उधार के दिन काटकर हर ऑफ़र की रैंकिंग होती है।'
              : 'Each offer is ranked after distance, mandi charges, and days you wait for payment.',
          },
          {
            n: '3',
            title: hi ? 'मानें या अस्वीकार करें' : 'Accept or say no',
            body: hi
              ? 'जांच का ग्रेड दाम खुद तय करता है। दोनों मानें तभी फ़ोन नंबर खुलता है।'
              : 'The inspected grade sets the price. Phone numbers open only after both sides agree.',
          },
        ].map((step) => (
          <div key={step.n} className="rounded-2xl bg-white border border-[#D9D3C7] p-5">
            <span className="grid place-items-center w-10 h-10 rounded-full bg-[#143D2B] text-white text-lg font-semibold">
              {step.n}
            </span>
            <h2 className="mt-3 text-lg font-semibold text-[#1A1D1B]">{step.title}</h2>
            <p className="mt-1 text-base text-[#3E433C]">{step.body}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-[#1A1D1B]">
              {hi ? 'नालंदा, 100 क्विंटल धान' : 'Nalanda, 100 quintals of paddy'}
            </h2>
            <p className="text-base text-[#3E433C]">
              {hi
                ? 'सबसे ऊँचा लिखा दाम तीसरे नंबर पर है। पास की मिल ज़्यादा पैसा देती है।'
                : 'The highest written price finishes last. The nearby mill pays more.'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {offers.map((offer) => (
            <article
              key={offer.name}
              className={`rounded-2xl p-5 ${
                offer.best ? 'bg-[#143D2B] text-white' : 'bg-white border border-[#D9D3C7]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`text-sm font-semibold ${offer.best ? 'text-[#D7E6DC]' : 'text-[#8C6D46]'}`}>
                    {offer.best ? (hi ? 'सबसे अच्छा' : 'Best money') : hi ? 'कम पैसा' : 'Less in hand'}
                  </p>
                  <h3 className="text-xl font-semibold">{offer.name}</h3>
                  <p className={`text-sm ${offer.best ? 'text-[#D7E6DC]' : 'text-[#3E433C]'}`}>{offer.detail}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm ${offer.best ? 'text-[#D7E6DC]' : 'text-[#3E433C]'}`}>
                    {hi ? 'हाथ में / क्विंटल' : 'In hand / quintal'}
                  </p>
                  <p className="money text-3xl font-semibold">{offer.net}</p>
                </div>
              </div>
              <p className={`mt-3 text-base ${offer.best ? 'text-[#E7F0EA]' : 'text-[#3E433C]'}`}>
                {hi ? 'लिखा दाम' : 'Written price'} {offer.quoted}
                {' · '}
                {hi ? 'कटाई' : 'Cut'} {offer.cut}
                {' · '}
                {offer.total}
              </p>
            </article>
          ))}
        </div>

        <button type="button" onClick={onGoToFarmer} className="btn-primary sm:max-w-sm">
          {hi ? 'अपनी फसल पर यह हिसाब खोलें' : 'Run this sum for my crop'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </section>

      <section className="rounded-2xl bg-[#EFEADF] p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1A1D1B]">
          <ShieldCheck className="w-5 h-5 text-[#143D2B]" />
          {hi ? 'भरोसे की बात' : 'What you can trust'}
        </h2>
        <ul className="space-y-2 text-base text-[#1A1D1B]">
          <li>{hi ? 'फोटो का अनुमान सिर्फ मदद है। असली ग्रेड जांच पर तय होता है।' : 'A photo estimate is only a hint. The real grade is set at inspection.'}</li>
          <li>{hi ? 'MSP और मंडी रेंज पर स्रोत और तारीख लिखी है। ये नमूना आंकड़े हैं।' : 'MSP and market ranges show a source and date. They are sample figures.'}</li>
          <li>{hi ? 'फ़ोन नंबर तब तक छिपा रहता है जब तक दोनों सौदा न मान लें।' : 'Phone numbers stay hidden until both sides accept the deal.'}</li>
          <li>{hi ? 'सुखाने या दवाई की सलाह के लिए अपने KVK अधिकारी से पूछें।' : 'For drying or treatment advice, ask your local KVK officer.'}</li>
        </ul>
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button type="button" onClick={onGoToContracts} className="btn-secondary sm:max-w-xs">
            {hi ? 'चल रहे सौदे देखें' : 'See open deals'}
          </button>
          <button
            type="button"
            onClick={onGoToResearch}
            className="min-h-12 px-2 text-base font-semibold text-[#143D2B] underline underline-offset-4 text-left cursor-pointer"
          >
            {hi ? 'शोध और सीमाएँ' : 'Research and limits'}
          </button>
        </div>
      </section>
    </div>
  );
};
