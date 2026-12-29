import { useState } from 'react';
import { Check, Copy, Home, Mail, Send } from 'lucide-react';
import {
  ABOUT_CONTENT,
  CONTACT_EMAIL_PLACEHOLDER,
  DISCLAIMER_CONTENT,
  PRIVACY_CONTENT,
  TERMS_CONTENT,
} from '../content/siteContent';
import { copyToClipboard } from '../lib/sound';

export type InfoPageKind = 'about' | 'contact' | 'privacy-policy' | 'terms' | 'disclaimer';

interface InfoPagesViewProps {
  page: InfoPageKind;
  onNavigate: (path: string) => void;
}

function RelatedLinks({ onNavigate, current }: { onNavigate: (path: string) => void; current: string }) {
  const links = [
    { path: '/about', label: 'About Us' },
    { path: '/contact', label: 'Contact Us' },
    { path: '/privacy-policy', label: 'Privacy Policy' },
    { path: '/terms', label: 'Terms of Use' },
    { path: '/disclaimer', label: 'Disclaimer' },
    { path: '/blog', label: 'Safety Blog' },
  ].filter((l) => l.path !== current);

  return (
    <section className="rounded-[20px] border border-[#e4dcf7] bg-[#f1eafd]/70 p-4">
      <h2 className="text-[14px] font-bold text-[#1c1033]">More Information</h2>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {links.map((link) => (
          <a
            key={link.path}
            href={link.path}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(link.path);
            }}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#e4dcf7] bg-white px-4 text-[13px] font-semibold text-[#5b21b6] transition hover:bg-[#e7ddfb]"
          >
            {link.label}
          </a>
        ))}
      </div>
    </section>
  );
}

function BackHomeBar({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('/');
        }}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f1eafd] px-4 text-[14px] font-bold text-[#5b21b6] transition hover:bg-[#e7ddfb] active:scale-95"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </a>
    </div>
  );
}

function ContactPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [prepared, setPrepared] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPrepared(false);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill out your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write a short message of at least 10 characters.');
      return;
    }
    setPrepared(true);
  };

  const handleCopyMessage = async () => {
    const formatted = `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`;
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-5">
      <BackHomeBar onNavigate={onNavigate} />

      <article className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
        <h1 className="text-[24px] font-extrabold leading-tight text-[#1c1033]">Contact Us</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#3b2f5e]">
          Have a question, found a broken page, or want to suggest a helpful improvement for Temp Mail + Number? Send your message details below or reach out using the contact email address listed here.
        </p>

        <div className="mt-4 flex items-start gap-3 rounded-[18px] border border-[#e4dcf7] bg-[#f1eafd] p-4">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#5b21b6]" aria-hidden="true" />
          <p className="text-[15px] font-semibold leading-relaxed text-[#1c1033] break-words">
            For questions or feedback, contact us at{' '}
            <span className="inline-block whitespace-nowrap rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-bold text-[#5b21b6]">
              {CONTACT_EMAIL_PLACEHOLDER}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="contact-name" className="block text-[14px] font-bold text-[#1c1033]">
              Name
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-[#e4dcf7] bg-[#faf8ff] px-4 text-[15px] text-[#1c1033] placeholder:text-[#6d6390] focus:border-[#5b21b6] focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/20"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-[14px] font-bold text-[#1c1033]">
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-[#e4dcf7] bg-[#faf8ff] px-4 text-[15px] text-[#1c1033] placeholder:text-[#6d6390] focus:border-[#5b21b6] focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/20"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-[14px] font-bold text-[#1c1033]">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your question or feedback here..."
              className="mt-1.5 w-full rounded-[16px] border border-[#e4dcf7] bg-[#faf8ff] px-4 py-3 text-[15px] leading-relaxed text-[#1c1033] placeholder:text-[#6d6390] focus:border-[#5b21b6] focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/20"
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-[14px] border border-[#fed7aa] bg-[#fff7ed] px-4 py-2.5 text-[14px] font-semibold text-[#c2410c]">
              {error}
            </p>
          ) : null}

          {prepared ? (
            <div className="space-y-3 rounded-[16px] border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-[14px] leading-relaxed text-[#14532d]">
              <p className="font-bold">Your message is ready to copy.</p>
              <p>
                Direct email delivery is not connected yet because{' '}
                <span className="font-mono font-bold">{CONTACT_EMAIL_PLACEHOLDER}</span> has not been replaced with a live email address. Copy your message below and send it once the contact email is set.
              </p>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#16a34a] px-5 text-[14px] font-bold text-white transition active:scale-95"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Message'}</span>
              </button>
            </div>
          ) : null}

          <button
            type="submit"
            className="tm-btn-grad flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(91,33,182,0.22)] transition active:scale-[0.98]"
          >
            <Send className="h-4.5 w-4.5" aria-hidden="true" />
            <span>Prepare Message</span>
          </button>
        </form>
      </article>

      <RelatedLinks onNavigate={onNavigate} current="/contact" />
    </div>
  );
}

export function InfoPagesView({ page, onNavigate }: InfoPagesViewProps) {
  if (page === 'contact') {
    return <ContactPage onNavigate={onNavigate} />;
  }

  if (page === 'about') {
    return (
      <div className="space-y-5">
        <BackHomeBar onNavigate={onNavigate} />

        <article className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
          <h1 className="text-[24px] font-extrabold leading-tight text-[#1c1033]">
            {ABOUT_CONTENT.title}
          </h1>
          <div className="mt-4 space-y-3.5 text-[15.5px] leading-relaxed text-[#3b2f5e]">
            {ABOUT_CONTENT.paragraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-6 border-t border-[#e4dcf7] pt-4 text-[14.5px] font-bold text-[#1c1033]">
            {ABOUT_CONTENT.developerCredit}
          </div>
        </article>

        <RelatedLinks onNavigate={onNavigate} current="/about" />
      </div>
    );
  }

  const content =
    page === 'privacy-policy'
      ? PRIVACY_CONTENT
      : page === 'terms'
        ? TERMS_CONTENT
        : DISCLAIMER_CONTENT;

  return (
    <div className="space-y-5">
      <BackHomeBar onNavigate={onNavigate} />

      <article className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
        <h1 className="text-[24px] font-extrabold leading-tight text-[#1c1033]">
          {content.title}
        </h1>
        <p className="mt-1 text-[13px] font-semibold text-[#6d6390]">
          {content.updatedLabel}
        </p>

        <div className="mt-5 space-y-5">
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-[17px] font-bold leading-snug text-[#5b21b6]">
                {section.heading}
              </h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#3b2f5e]">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>

      <RelatedLinks onNavigate={onNavigate} current={`/${page}`} />
    </div>
  );
}
