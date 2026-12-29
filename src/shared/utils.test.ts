import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAIL_DOMAINS,
  generateTempEmail,
  extractOtp,
  detectAppBrand,
  cleanEmailContent,
  getNumberStatus,
  formatRelativeAge,
  parseRelativeTimeToMs,
  sortCountriesByLive,
  matchesCountrySearch,
  detectCountryByPhone,
  isValidEmailAddress,
  getZoneClock,
} from './utils';

test('generateTempEmail always produces exactly 10 char local part with first digit 1-9', () => {
  const prev = generateTempEmail({ random: () => 0.1 });
  const local1 = prev.address.split('@')[0];
  assert.equal(local1.length, 10);
  const firstDigit1 = local1.match(/[0-9]/)?.[0];
  assert.ok(firstDigit1 && firstDigit1 !== '0');
  assert.ok((MAIL_DOMAINS as readonly string[]).includes(prev.domain));

  for (let i = 0; i < 40; i += 1) {
    const next = generateTempEmail({ excludeName: prev.name, excludeDomain: prev.domain });
    const [local, domain] = next.address.split('@');
    assert.equal(local.length, 10, `Expected 10 chars, got ${local}`);
    assert.notEqual(next.name, prev.name);
    assert.notEqual(domain, prev.domain);
    assert.ok(isValidEmailAddress(next.address));
    const digit = local.match(/\d/)?.[0];
    assert.ok(digit && Number(digit) >= 1 && Number(digit) <= 9);
    assert.ok(!/satyam|paswan|bihari/i.test(local));
  }
});

test('extractOtp detects genuine OTPs and rejects years/amounts/refs', () => {
  assert.equal(extractOtp('Your Instagram code is 482913. Do not share it.'), '482913');
  assert.equal(extractOtp('123 456 is your verification code.'), '123456');
  assert.equal(extractOtp('Use 789-012 to sign in to your account.'), '789012');
  assert.equal(extractOtp('G-654321 is your Google verification code.'), '654321');
  assert.equal(extractOtp('Talabat verification code is 846684'), '846684');
  assert.equal(extractOtp('Hello user,\n\n551234\n\nValid for 10 mins.'), '551234');
  // Reject non-OTPs
  assert.equal(extractOtp('Copyright 2026 Acme Corp. All rights reserved.'), null);
  assert.equal(extractOtp('Your order #482910 has been confirmed. Total ₹1250.'), null);
  assert.equal(extractOtp('Click https://example.com/verify?token=987654321 to continue.'), null);
  assert.equal(extractOtp('Thank you for joining us today!'), null);
});

test('detectAppBrand prioritizes message text over sender name', () => {
  const igFromFb = detectAppBrand({
    sender: 'FACEBOOK',
    text: '482913 is your Instagram code. Don’t share it.',
  });
  assert.equal(igFromFb.appName, 'Instagram');
  assert.equal(igFromFb.isKnownApp, true);
  assert.equal(igFromFb.senderMatchesApp, false);

  const wa = detectAppBrand({
    sender: 'VM-WHATSAP',
    text: 'Your WhatsApp code: 123-456',
  });
  assert.equal(wa.appName, 'WhatsApp');
  assert.equal(wa.appColor, '#25d366');

  const unknown = detectAppBrand({
    sender: 'AD-MYBANK',
    text: 'Welcome to our service.',
  });
  assert.equal(unknown.appName, 'MYBANK');
  assert.equal(unknown.isKnownApp, false);
});

test('cleanEmailContent converts HTML to text and keeps only auth/confirm links', () => {
  const html = `
    <html><head><style>body{color:red}</style></head>
    <body>
      <p>Hello! Please <a href="https://example.com/verify?token=abc">Verify email</a> now.</p>
      <p><a href="https://example.com/unsubscribe?u=1">Unsubscribe</a></p>
      <p><a href="https://facebook.com/example">Facebook</a></p>
      <p><a href="https://example.com/privacy">Privacy Policy</a></p>
      <p><a href="javascript:alert(1)">Confirm</a></p>
    </body></html>
  `;
  const cleaned = cleanEmailContent(html, '');
  assert.ok(cleaned.text.includes('Verify email'));
  assert.ok(!cleaned.text.includes('color:red'));
  assert.equal(cleaned.actionLinks.length, 1);
  assert.equal(cleaned.actionLinks[0].kind, 'verify');
  assert.equal(cleaned.actionLinks[0].url, 'https://example.com/verify?token=abc');
});

test('status, relative age, and relative time parser work accurately', () => {
  const now = 1_767_000_000_000;
  assert.equal(getNumberStatus(now - 5 * 60_000, now), 'live');
  assert.equal(getNumberStatus(now - 2 * 3600_000, now), 'slow');
  assert.equal(getNumberStatus(now - 30 * 3600_000, now), 'band');
  assert.equal(getNumberStatus(null, now), 'band');

  assert.equal(formatRelativeAge(now - 1000, now), 'abhi');
  assert.equal(formatRelativeAge(now - 15_000, now), '15 sec');
  assert.equal(formatRelativeAge(now - 3 * 60_000, now), '3 min');
  assert.equal(formatRelativeAge(now - 4 * 3600_000, now), '4 ghante');
  assert.equal(formatRelativeAge(now - 2 * 86400_000, now), '2 din');

  const parsed = parseRelativeTimeToMs('18 min ago', now);
  assert.equal(parsed, now - 18 * 60_000);
});

test('countries sort by Live and recency without pinning India', () => {
  const now = Date.now();
  const sorted = sortCountriesByLive([
    { name: 'India', liveCount: 0, lastMessageAtMs: null },
    { name: 'Finland', liveCount: 3, lastMessageAtMs: now - 600_000 },
    { name: 'UK', liveCount: 5, lastMessageAtMs: now - 60_000 },
    { name: 'France', liveCount: 0, lastMessageAtMs: now - 100_000_000 },
  ]);
  assert.deepEqual(sorted.map((c) => c.name), ['UK', 'Finland', 'France', 'India']);
  assert.equal(matchesCountrySearch({ name: 'India', shortName: 'India', dialCode: '+91', slug: 'india' }, '+91'), true);
  assert.equal(matchesCountrySearch({ name: 'United Kingdom', shortName: 'UK', dialCode: '+44', slug: 'uk' }, 'uk'), true);
  assert.equal(detectCountryByPhone('447378911748', 'india')?.slug, 'uk');
});

test('getZoneClock returns single-line time and accurate day/night flag', () => {
  // 2026-12-29T06:00:00Z = 11:30 AM IST (day), 01:00 AM EST (night)
  const ts = Date.parse('2026-12-29T06:00:00Z');
  const ist = getZoneClock(ts, 'Asia/Kolkata');
  const est = getZoneClock(ts, 'America/New_York');
  assert.equal(ist.isDay, true);
  assert.equal(est.isDay, false);
  assert.ok(/am|pm/.test(ist.time));
  assert.ok(/am|pm/.test(est.time));
});
