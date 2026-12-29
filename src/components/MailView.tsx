import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Mail,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { ActionLink, MailDetail, MailSummary } from '../types';
import type { UiLabels } from '../lib/i18n';
import { copyToClipboard } from '../lib/sound';
import { formatIndiaMailTime, isSafeHttpUrl } from '../shared/utils';

interface MailViewProps {
  address: string | null;
  initializing?: boolean;
  creating: boolean;
  mails: MailSummary[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  inboxOpen: boolean;
  onToggleInbox: () => void;
  onRefresh: () => void;
  onDeleteAddress: () => void;
  onCreateNewMail: () => void;
  selectedMail: MailSummary | null;
  selectedDetail: MailDetail | null;
  detailLoading: boolean;
  detailError: string | null;
  onOpenMail: (mail: MailSummary) => void;
  onBackToInbox: () => void;
  onHideMail: (mailId: string) => void;
  labels: UiLabels;
}

function renderTextWithSafeLinks(text: string, actionLinks: ActionLink[]) {
  if (!text) return null;

  // Build lookup of action links whose label appears verbatim inside text
  const usedUrls = new Set<string>();
  const urlRegex = /(https?:\/\/[^\s<>"')]+)/gi;
  const parts = text.split(urlRegex);

  const inlineRendered = parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part) && isSafeHttpUrl(part)) {
      usedUrls.add(part);
      return (
        <a
          key={`u-${idx}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-semibold text-[#5b21b6] underline decoration-[#7c3aed]/70 underline-offset-2 hover:text-[#7c3aed]"
        >
          {part}
        </a>
      );
    }

    // Inline match for action link labels (e.g., "Confirm", "Sign in", "Verify")
    let segments: Array<string | { label: string; url: string }> = [part];
    for (const link of actionLinks) {
      if (!link.label || link.label.length < 3) continue;
      if (!isSafeHttpUrl(link.url)) continue;
      const escaped = link.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRe = new RegExp(`(${escaped})`, 'i');
      const nextSegments: Array<string | { label: string; url: string }> = [];
      let matchedThisLink = false;
      for (const seg of segments) {
        if (typeof seg !== 'string' || matchedThisLink) {
          nextSegments.push(seg);
          continue;
        }
        const m = wordRe.exec(seg);
        if (!m) {
          nextSegments.push(seg);
          continue;
        }
        matchedThisLink = true;
        usedUrls.add(link.url);
        if (m.index > 0) nextSegments.push(seg.slice(0, m.index));
        nextSegments.push({ label: m[1], url: link.url });
        const after = seg.slice(m.index + m[1].length);
        if (after) nextSegments.push(after);
      }
      segments = nextSegments;
    }

    return (
      <span key={`t-${idx}`}>
        {segments.map((seg, sIdx) =>
          typeof seg === 'string' ? (
            <span key={sIdx}>{seg}</span>
          ) : (
            <a
              key={sIdx}
              href={seg.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#5b21b6] underline decoration-[#7c3aed] underline-offset-2 hover:text-[#7c3aed]"
            >
              {seg.label}
            </a>
          ),
        )}
      </span>
    );
  });

  const fallbackLinks = actionLinks.filter((l) => !usedUrls.has(l.url) && isSafeHttpUrl(l.url));

  return (
    <>
      <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1c1033]">
        {inlineRendered}
      </div>
      {fallbackLinks.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#e4dcf7] pt-3">
          {fallbackLinks.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-[#5b21b6] underline decoration-[#7c3aed] underline-offset-2 hover:text-[#7c3aed]"
            >
              <span>{link.label}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function MailView({
  address,
  initializing = false,
  creating,
  mails,
  loading,
  refreshing,
  error,
  inboxOpen,
  onToggleInbox,
  onRefresh,
  onDeleteAddress,
  onCreateNewMail,
  selectedMail,
  selectedDetail,
  detailLoading,
  detailError,
  onOpenMail,
  onBackToInbox,
  onHideMail,
  labels,
}: MailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [addrCopied, setAddrCopied] = useState(false);
  const [otpCopyState, setOtpCopyState] = useState<Record<string, 'ok' | 'fail'>>({});

  const handleCopyAddress = async () => {
    if (!address) return;
    const ok = await copyToClipboard(address);
    if (ok) {
      setAddrCopied(true);
      window.setTimeout(() => setAddrCopied(false), 2000);
    }
  };

  const handleCopyOtp = async (e: React.MouseEvent, key: string, otp: string) => {
    e.stopPropagation();
    const ok = await copyToClipboard(otp);
    setOtpCopyState((prev) => ({ ...prev, [key]: ok ? 'ok' : 'fail' }));
    window.setTimeout(() => {
      setOtpCopyState((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 2000);
  };

  const handleConfirmDelete = () => {
    setConfirmDelete(false);
    onDeleteAddress();
  };

  const activeMailView = selectedDetail ?? selectedMail;

  const readerContent = useMemo(() => {
    if (!selectedDetail) return null;
    if (!selectedDetail.text.trim() && selectedDetail.actionLinks.length === 0) {
      return <p className="text-[14px] text-[#6d6390]">Is mail me text nahi hai.</p>;
    }
    return renderTextWithSafeLinks(selectedDetail.text, selectedDetail.actionLinks);
  }, [selectedDetail]);

  return (
    <div className="space-y-4">
      {/* Address card OR Shimmer while initializing OR Create New Mail button */}
      {initializing && !address ? (
        <section
          aria-label="Creating temporary email address"
          className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-4 shadow-[0_4px_16px_rgba(91,33,182,0.06)]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="tm-shimmer h-7 flex-1 rounded-full" />
            <div className="tm-shimmer h-11 w-11 shrink-0 rounded-full" />
            <div className="tm-shimmer h-11 w-11 shrink-0 rounded-full" />
          </div>
          <p className="mt-2 text-[12px] font-medium text-[#6d6390]">Ban raha hai…</p>
        </section>
      ) : address ? (
        <section
          aria-label="Temporary email address"
          className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-4 shadow-[0_4px_16px_rgba(91,33,182,0.06)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p
                className="break-all text-[15.5px] font-bold leading-snug tracking-tight text-[#1c1033] sm:text-[18px]"
                data-testid="temp-mail-address"
              >
                {address}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAddress}
                aria-label="Copy email address"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e7ddfb] text-[#5b21b6] transition hover:bg-[#ddd0fa] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#5b21b6]"
              >
                {addrCopied ? (
                  <Check className="h-5 w-5 text-[#15803d]" />
                ) : (
                  <Copy className="h-5 w-5" />
                )}
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete email address"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#c2410c] border border-[#e4dcf7] transition hover:bg-[#fff7ed] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#c2410c]"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] whitespace-nowrap rounded-full bg-[#c2410c] px-3.5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#9a3412] active:scale-95"
                >
                  Pakka delete?
                </button>
              )}
            </div>
          </div>
          {confirmDelete ? (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[32px] px-2 text-[12px] font-semibold text-[#6d6390] hover:text-[#1c1033]"
              >
                Cancel
              </button>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-4 text-center">
          <button
            type="button"
            disabled={creating}
            onClick={onCreateNewMail}
            className="tm-btn-grad flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_22px_rgba(91,33,182,0.28)] transition active:scale-[0.98] disabled:opacity-75"
          >
            <Mail className="h-5 w-5" />
            <span>{creating ? 'Ban raha hai…' : 'Get Email — Naya Mail Banao'}</span>
          </button>
        </section>
      )}

      {/* Collapsible Inbox card with deep lavender 2px ring */}
      <section
        aria-label="Email Inbox"
        className="overflow-hidden rounded-[22px] border-2 border-[#e7ddfb] bg-white shadow-[0_4px_18px_rgba(91,33,182,0.06)]"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <button
            type="button"
            onClick={onToggleInbox}
            aria-expanded={inboxOpen}
            className="flex min-h-[44px] flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#5b21b6]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1eafd] text-[#5b21b6]">
              <Mail className="h-4.5 w-4.5" />
            </span>
            <span className="text-[17px] font-bold text-[#1c1033]">Inbox</span>
            {mails.length > 0 ? (
              <span className="text-[13px] font-semibold text-[#6d6390] tabular-nums">
                ({mails.length})
              </span>
            ) : null}
            <span className="ml-auto text-[#5b21b6]">
              {inboxOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </span>
          </button>
        </div>

        {inboxOpen ? (
          <div className="border-t border-[#e4dcf7] px-4 pb-4 pt-3">
            {/* Mail Reader inside Inbox card */}
            {selectedMail ? (
              <div>
                <button
                  type="button"
                  onClick={onBackToInbox}
                  className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#f1eafd] px-4 text-[14px] font-semibold text-[#5b21b6] transition hover:bg-[#e7ddfb] active:scale-[0.98]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Inbox wapas</span>
                </button>

                <h2 className="text-[18px] font-bold leading-snug text-[#1c1033]">
                  {activeMailView?.subject ?? selectedMail.subject}
                </h2>

                <div className="mt-3 flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold text-white"
                    style={{
                      background:
                        activeMailView?.otp && activeMailView.appColor
                          ? activeMailView.appColor
                          : '#1d8fe0',
                      color:
                        activeMailView?.otp && activeMailView.appTextColor
                          ? activeMailView.appTextColor
                          : '#ffffff',
                    }}
                    aria-hidden="true"
                  >
                    {(activeMailView?.fromName || 'M').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-bold text-[#1c1033]">
                        {activeMailView?.fromName ?? selectedMail.fromName}
                      </span>
                      <span className="shrink-0 text-[12px] text-[#6d6390] tabular-nums">
                        {formatIndiaMailTime(activeMailView?.dateMs ?? selectedMail.dateMs)}
                      </span>
                    </div>
                    {(activeMailView?.fromEmail || selectedMail.fromEmail) ? (
                      <p className="truncate text-[12px] text-[#6d6390]">
                        {activeMailView?.fromEmail ?? selectedMail.fromEmail}
                      </p>
                    ) : null}
                  </div>
                </div>

                {activeMailView?.otp ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#f59e0b]/40 bg-[#fef3c7] px-4 py-3">
                    <div>
                      <p className="text-[12px] font-semibold text-[#92400e]/85">
                        {activeMailView.appName || 'App'} OTP
                      </p>
                      <p className="text-[22px] font-extrabold tracking-wide text-[#92400e] tabular-nums">
                        {activeMailView.appName || 'App'} OTP: {activeMailView.otp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyOtp(e, `detail-${activeMailView.id}`, activeMailView.otp!)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#5b21b6] px-4 text-[14px] font-bold text-white transition active:scale-95"
                    >
                      <Copy className="h-4 w-4" />
                      <span>
                        {otpCopyState[`detail-${activeMailView.id}`] === 'ok'
                          ? '✓ Copy'
                          : otpCopyState[`detail-${activeMailView.id}`] === 'fail'
                            ? 'Nahi hua'
                            : 'Copy'}
                      </span>
                    </button>
                  </div>
                ) : null}

                <div className="my-4 border-t border-[#e4dcf7]" />

                {detailLoading && !selectedDetail ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                    <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#e7ddfb] border-t-[#5b21b6]" />
                    <p className="text-[14px] font-medium text-[#6d6390]">Mail load ho raha hai…</p>
                  </div>
                ) : detailError && !selectedDetail ? (
                  <div className="rounded-[18px] bg-[#f1eafd] p-4 text-center">
                    <p className="text-[14px] font-medium text-[#6d6390]">{detailError}</p>
                  </div>
                ) : (
                  readerContent
                )}

                <div className="mt-6 border-t border-[#e4dcf7] pt-3">
                  <button
                    type="button"
                    onClick={() => onHideMail(selectedMail.id)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#fff7ed] px-4 text-[14px] font-semibold text-[#c2410c] border border-[#fed7aa] transition hover:bg-[#ffedd5] active:scale-[0.98]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Ye mail delete karo</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Inbox List */
              <div>
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={!address || refreshing}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#f1eafd] px-4 text-[13px] font-semibold text-[#5b21b6] transition hover:bg-[#e7ddfb] active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                    <span>{labels.refresh}</span>
                  </button>
                </div>

                {!address ? (
                  <div className="flex flex-col items-center justify-center rounded-[18px] bg-[#f1eafd] px-4 py-10 text-center">
                    <Mail className="h-10 w-10 text-[#5b21b6]/70" />
                    <p className="mt-2 text-[15px] font-semibold text-[#1c1033]">No emails yet</p>
                  </div>
                ) : loading && mails.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[18px] bg-[#f1eafd] px-4 py-10 text-center">
                    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#e7ddfb] border-t-[#5b21b6]" />
                    <p className="mt-3 text-[15px] font-semibold text-[#5b21b6]">OTP dhoondh raha hai…</p>
                    <button
                      type="button"
                      onClick={onRefresh}
                      className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-5 text-[14px] font-bold text-white active:scale-95"
                    >
                      Phir try karo
                    </button>
                  </div>
                ) : error && mails.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[18px] bg-[#f1eafd] px-4 py-10 text-center">
                    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#e7ddfb] border-t-[#5b21b6]" />
                    <p className="mt-3 text-[15px] font-semibold text-[#5b21b6]">OTP dhoondh raha hai…</p>
                    <p className="mt-1 text-[12px] text-[#6d6390]">{error}</p>
                    <button
                      type="button"
                      onClick={onRefresh}
                      className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-5 text-[14px] font-bold text-white active:scale-95"
                    >
                      Phir try karo
                    </button>
                  </div>
                ) : mails.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[18px] bg-[#f1eafd] px-4 py-10 text-center">
                    <Mail className="h-11 w-11 text-[#5b21b6]/75" />
                    <p className="mt-2.5 text-[16px] font-bold text-[#1c1033]">No emails yet</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {mails.map((mail) => {
                      const isNew = Boolean(mail.isNew);
                      const otpState = otpCopyState[mail.id];
                      return (
                        <div
                          key={mail.id}
                          className={`rounded-[18px] border p-3.5 transition ${
                            isNew
                              ? 'border-[#22c55e]/60 bg-[#dcfce7]'
                              : 'border-[#e4dcf7] bg-white hover:bg-[#f1eafd]/40'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenMail(mail)}
                            className="flex w-full items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#5b21b6]"
                          >
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${
                                isNew ? 'ring-2 ring-[#22c55e]' : ''
                              }`}
                              style={{
                                background: mail.otp && mail.appColor ? mail.appColor : '#1d8fe0',
                                color: mail.otp && mail.appTextColor ? mail.appTextColor : '#ffffff',
                              }}
                              aria-hidden="true"
                            >
                              {(mail.otp && mail.appName ? mail.appName : mail.fromName || 'M')
                                .slice(0, 1)
                                .toUpperCase()}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`flex min-w-0 items-center gap-1.5 truncate text-[15px] text-[#1c1033] ${
                                    isNew ? 'font-extrabold' : 'font-bold'
                                  }`}
                                >
                                  {isNew ? (
                                    <span
                                      className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#22c55e]"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                  <span className="truncate">{mail.fromName}</span>
                                </span>
                                <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-[#6d6390] tabular-nums">
                                  {formatIndiaMailTime(mail.dateMs)}
                                </span>
                              </div>
                              <p
                                className={`mt-0.5 truncate text-[14px] text-[#1c1033] ${
                                  isNew ? 'font-bold' : 'font-semibold'
                                }`}
                              >
                                {mail.subject}
                              </p>
                              {mail.snippet ? (
                                <p className="mt-0.5 truncate text-[13px] text-[#6d6390]">
                                  {mail.snippet}
                                </p>
                              ) : null}
                            </div>
                          </button>

                          {mail.otp ? (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-[52px]">
                              <span className="inline-flex min-h-[36px] items-center rounded-full bg-[#fef3c7] px-3 text-[13px] font-bold text-[#92400e] tabular-nums">
                                {mail.appName || 'App'} OTP {mail.otp}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleCopyOtp(e, mail.id, mail.otp!)}
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-[#5b21b6] px-4 text-[13px] font-bold text-white transition active:scale-95"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>
                                  {otpState === 'ok'
                                    ? '✓ Copy'
                                    : otpState === 'fail'
                                      ? 'Nahi hua'
                                      : 'Copy'}
                                </span>
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
