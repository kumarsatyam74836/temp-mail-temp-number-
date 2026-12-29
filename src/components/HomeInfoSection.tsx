import { BookOpen, CheckCircle2, ChevronDown, Mail, ShieldAlert, Smartphone } from 'lucide-react';
import { HOME_CONTENT } from '../content/siteContent';

interface HomeInfoSectionProps {
  onNavigate: (path: string) => void;
}

export function HomeInfoSection({ onNavigate }: HomeInfoSectionProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="mt-8 space-y-6 border-t border-[#e4dcf7] pt-6">
      {/* What is Temp Mail + Number? */}
      <section className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.05)]">
        <h2 className="text-[20px] font-extrabold leading-snug text-[#1c1033]">
          {HOME_CONTENT.whatIsTitle}
        </h2>
        <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[#3b2f5e]">
          {HOME_CONTENT.whatIsParagraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-5 shadow-[0_4px_16px_rgba(91,33,182,0.05)]">
        <h2 className="text-[20px] font-extrabold leading-snug text-[#1c1033]">
          {HOME_CONTENT.howItWorksTitle}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-[18px] border border-[#e4dcf7] bg-white p-4">
            <h3 className="flex items-center gap-2 text-[16px] font-bold text-[#5b21b6]">
              <Mail className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>Temporary Email</span>
            </h3>
            <ol className="mt-3 space-y-2.5 text-[14.5px] leading-relaxed text-[#3b2f5e]">
              {HOME_CONTENT.mailSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f1eafd] text-[12px] font-extrabold text-[#5b21b6]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[18px] border border-[#e4dcf7] bg-white p-4">
            <h3 className="flex items-center gap-2 text-[16px] font-bold text-[#15803d]">
              <Smartphone className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>Public Numbers</span>
            </h3>
            <ol className="mt-3 space-y-2.5 text-[14.5px] leading-relaxed text-[#3b2f5e]">
              {HOME_CONTENT.numberSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dcfce7] text-[12px] font-extrabold text-[#15803d]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.05)]">
        <h2 className="text-[20px] font-extrabold leading-snug text-[#1c1033]">
          {HOME_CONTENT.benefitsTitle}
        </h2>
        <ul className="mt-4 space-y-3">
          {HOME_CONTENT.benefits.map((item) => (
            <li key={item.title} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16a34a]" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-[#1c1033]">{item.title}</h3>
                <p className="mt-0.5 text-[14px] leading-relaxed text-[#4f4470]">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Safety Tips */}
      <section className="rounded-[22px] border border-[#fed7aa] bg-[#fff7ed] p-5 shadow-[0_4px_16px_rgba(194,65,12,0.05)]">
        <h2 className="flex items-center gap-2 text-[20px] font-extrabold leading-snug text-[#9a3412]">
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{HOME_CONTENT.safetyTitle}</span>
        </h2>
        <ul className="mt-3 space-y-2.5 text-[14.5px] leading-relaxed text-[#7c2d12]">
          {HOME_CONTENT.safetyTips.map((tip, idx) => (
            <li key={idx} className="flex gap-2">
              <span aria-hidden="true" className="font-bold">•</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ (10 items — native <details> keeps all answers indexed and scannable) */}
      <section className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.05)]">
        <h2 className="text-[20px] font-extrabold leading-snug text-[#1c1033]">
          {HOME_CONTENT.faqTitle}
        </h2>
        <div className="mt-4 space-y-2.5">
          {HOME_CONTENT.faqs.map((faq, idx) => (
            <details
              key={faq.question}
              open={idx === 0}
              className="group rounded-[16px] border border-[#e4dcf7] bg-[#f1eafd]/45 open:bg-[#f1eafd]/70 transition"
            >
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[15px] font-bold text-[#1c1033]">
                <span>{idx + 1}. {faq.question}</span>
                <ChevronDown
                  className="h-4.5 w-4.5 shrink-0 text-[#5b21b6] transition group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-[#e4dcf7]/80 px-4 pb-3.5 pt-2.5 text-[14.5px] leading-relaxed text-[#3b2f5e]">
                {faq.answer}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[#f1eafd] px-4 py-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1c1033]">
            <BookOpen className="h-4.5 w-4.5 shrink-0 text-[#5b21b6]" aria-hidden="true" />
            <span>Want practical privacy &amp; OTP guides?</span>
          </div>
          <a
            href="/blog"
            onClick={(e) => handleLink(e, '/blog')}
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#5b21b6] px-4 text-[13.5px] font-bold text-white transition hover:bg-[#7c3aed] active:scale-95"
          >
            Read Blog Guides
          </a>
        </div>
      </section>
    </div>
  );
}
