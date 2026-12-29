export interface FaqItem {
  question: string;
  answer: string;
}

export const CONTACT_EMAIL_PLACEHOLDER = '[YOUR-CONTACT-EMAIL]';

export const HOME_CONTENT = {
  whatIsTitle: 'What is Temp Mail + Number?',
  whatIsParagraphs: [
    'Temp Mail + Number is a free online inbox tool that gives you a disposable email address and access to public temporary phone numbers in one simple screen. It is designed for quick verification codes and one-time passwords (OTPs) so you can keep your real email inbox cleaner and reduce unwanted marketing messages.',
    'There is no sign-up, login, or payment required to use it. Just copy the temporary address or pick an active public number, wait a few seconds for incoming messages to appear, and remember that public SMS numbers are visible to everyone who visits the page.',
  ],
  howItWorksTitle: 'How It Works',
  mailSteps: [
    'Open the app and your temporary email address is created automatically at the top of the screen.',
    'Tap the copy button and paste that address on the website or app where you want to receive a verification email.',
    'Stay on the page—your inbox refreshes every 3 seconds automatically, and you can tap any email to read it or delete the address when finished.',
  ],
  numberSteps: [
    'Tap the Number tab at the bottom menu and choose a country with active numbers.',
    'Pick a Live number, copy it, and open its SMS inbox view inside the app.',
    'Wait for the incoming message or OTP to appear (the inbox checks every 3 seconds), then copy the code right from the message card.',
  ],
  benefitsTitle: 'Benefits',
  benefits: [
    {
      title: 'Less Inbox Spam',
      text: 'Keep promotions, newsletters, and noisy sign-up emails out of your everyday email account.',
    },
    {
      title: 'Hide Your Personal Email',
      text: 'Share a disposable address on unfamiliar or short-term websites instead of exposing your main email.',
    },
    {
      title: 'Fast OTP Viewing',
      text: 'Inboxes check automatically every 3 seconds and highlight verification codes for quick one-tap copying.',
    },
    {
      title: 'Completely Free',
      text: 'Use the temporary email inbox and public phone number list without subscriptions or hidden fees.',
    },
    {
      title: 'No Sign-Up Needed',
      text: 'Start immediately without creating an account, picking a password, or handing over personal details.',
    },
  ],
  safetyTitle: 'Safety Tips',
  safetyTips: [
    'Never use temporary emails or public phone numbers for banking, payments, shopping accounts with saved cards, government services, or any important personal account.',
    'Anyone can open a public phone number and read the OTPs or SMS messages sent to it. Treat every public SMS message as public information.',
    'Always use your real private email address and personal mobile number for accounts you plan to keep or recover later.',
    'Do not enter your real personal password on accounts linked to a disposable email or public SMS number.',
  ],
  faqTitle: 'Frequently Asked Questions',
  faqs: [
    {
      question: 'What is a temporary email?',
      answer:
        'A temporary email is a short-term, disposable inbox address you can use instead of your real email for quick verifications or one-time checks. When you are done with it, you can simply delete it so unwanted follow-up emails stop reaching your personal inbox.',
    },
    {
      question: 'Can I send email from this address?',
      answer:
        'No, this temporary email is strictly receive-only. You can open incoming messages and copy verification codes, but sending, replying, and forwarding emails are not supported.',
    },
    {
      question: 'How long does the temporary email work?',
      answer:
        'Your address stays active during your current session until you delete it or the mail service clears old messages. Because disposable domains rotate or expire messages automatically, do not rely on a temporary inbox for long-term storage.',
    },
    {
      question: 'Who can see OTPs on public numbers?',
      answer:
        'Anyone visiting the app can view OTPs and SMS messages sent to public phone numbers. These numbers are shared, not private, so never use them for confidential or personal verification.',
    },
    {
      question: 'Why did my OTP not arrive?',
      answer:
        'Some websites block disposable email domains or shared public numbers, and SMS routes can occasionally be delayed or busy. Wait a few moments, tap Refresh, or try a different active Live number if the code does not show up.',
    },
    {
      question: 'Is this safe for bank or personal accounts?',
      answer:
        'No. Never link banking apps, payment wallets, work accounts, social profiles you care about, or recovery settings to a temporary email or public number. Anyone could lose access or see incoming codes on a shared number.',
    },
    {
      question: 'Do I need to sign up?',
      answer:
        'No sign-up or login is required. As soon as you open Temp Mail + Number, a temporary email address is prepared automatically and the public number list is ready to browse.',
    },
    {
      question: 'Is this service free?',
      answer:
        'Yes, the core temporary email inbox and public phone number viewer are free to use with no subscription or payment feature inside the app.',
    },
    {
      question: 'Can I change my temporary email address?',
      answer:
        'Yes. You use one temporary address at a time—tap the delete icon next to your current address, confirm deletion, and then create a brand-new address with a different random name.',
    },
    {
      question: 'What should I do if a number is not active?',
      answer:
        'Go back to the country list and pick a number marked with a green Live dot inside the Active Number tab. Numbers in the Unlive tab have not received recent SMS messages and are less likely to deliver codes quickly.',
    },
  ] as FaqItem[],
};

export const ABOUT_CONTENT = {
  title: 'About Us',
  paragraphs: [
    'Temp Mail + Number is a simple web utility built to help everyday users view one-time verification emails and public SMS messages without cluttering their personal inbox. Everything runs straight in the browser with a clean, mobile-first layout.',
    'This tool was created because too many websites ask for an email address just to let you download a file, test a feature, or browse briefly. Having a lightweight receive-only inbox and a list of public numbers in one place saves time and helps reduce everyday spam.',
    'On the Mail screen, the app creates a single temporary email address automatically and checks for new messages every 3 seconds. On the Number screen, you can browse countries, see which public numbers recently received messages, and open their shared SMS inbox directly inside the app.',
    'Temp Mail + Number is not a replacement for your real email account or personal phone number. Because disposable emails expire and public SMS numbers are visible to everyone, always keep your personal, financial, and long-term accounts on private contact details that only you control.',
  ],
  developerCredit: 'Developer: Satyam Bihari Paswan',
};

export const PRIVACY_CONTENT = {
  title: 'Privacy Policy',
  updatedLabel: 'Last updated: December 2026',
  sections: [
    {
      heading: 'Receive-Only Temporary Email',
      body: 'Temporary email addresses provided by Temp Mail + Number are strictly receive-only. We do not support sending, replying, or forwarding emails from these addresses. Incoming messages are meant only for short-term viewing and should not contain sensitive personal information.',
    },
    {
      heading: 'Public Phone Numbers Are Shared',
      body: 'All phone numbers shown inside the Number tab are public, shared numbers. Any OTP or SMS message delivered to a public number can be seen by other visitors using this website. Do not use these numbers for banking, payments, private messages, or important personal accounts.',
    },
    {
      heading: 'Personal Information & No Login',
      body: 'This website does not require sign-up, accounts, passwords, your personal phone number, or your home address. Session preferences such as your selected language and temporary viewing history stay locally inside your browser session. We do not claim to sell personal data.',
    },
    {
      heading: 'Cookies & Third-Party Advertising',
      body: 'This website may use cookies or similar browser storage to remember basic settings and keep the tool working smoothly. Third-party vendors, including Google, may use cookies to serve ads based on a user’s prior visits to this website or other websites on the internet.',
    },
    {
      heading: 'Managing Personalized Ads',
      body: 'You can opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com). You can also manage or block cookies directly from your browser settings at any time.',
    },
    {
      heading: 'External Links & Third-Party Policies',
      body: 'Incoming emails or helpful references may link to external websites outside our control. When you leave Temp Mail + Number and visit another site, that website’s own privacy policy and terms will apply.',
    },
  ],
};

export const TERMS_CONTENT = {
  title: 'Terms of Use',
  updatedLabel: 'Last updated: December 2026',
  sections: [
    {
      heading: 'Free “As-Is” Service',
      body: 'Temp Mail + Number is provided free of charge on an “as is” and “as available” basis. We make no promises that the site will always stay online, error-free, or compatible with every third-party service.',
    },
    {
      heading: 'No Guarantee of OTP Delivery',
      body: 'We cannot guarantee that every verification email or SMS OTP will arrive or arrive quickly. Many websites block disposable email domains or shared public phone numbers, and message delivery depends on factors outside our control.',
    },
    {
      heading: 'Acceptable Use Only',
      body: 'You agree not to use this website for fraud, scams, spam, harassment, unlawful activities, or anything that harms other people or services. Misuse of the tool is strictly prohibited.',
    },
    {
      heading: 'Public Numbers & User Responsibility',
      body: 'Public phone numbers and their incoming messages are not private. Anything sent to a shared number may be visible to other visitors. You use temporary emails and public numbers strictly at your own responsibility.',
    },
    {
      heading: 'Changes or Discontinuation',
      body: 'Features, available domains, active numbers, or these Terms of Use may be updated, paused, or discontinued at any time without prior notice. Continuing to use the site means you accept the updated terms.',
    },
  ],
};

export const DISCLAIMER_CONTENT = {
  title: 'Disclaimer',
  updatedLabel: 'Last updated: December 2026',
  sections: [
    {
      heading: 'General Utility Purpose',
      body: 'All tools, guides, and blog articles on Temp Mail + Number are provided for general, everyday informational use. They are meant to help users understand online privacy, spam reduction, and OTP safety.',
    },
    {
      heading: 'Third-Party Acceptance & Delivery',
      body: 'Whether an OTP arrives or whether a third-party website accepts a temporary email or public phone number is completely outside our control. Availability can change at any moment as external services update their rules.',
    },
    {
      heading: 'Limitation of Responsibility',
      body: 'We are not responsible for any missed codes, locked accounts, expired messages, data exposure on shared numbers, or other losses resulting from the use of temporary emails or public phone numbers. You use this service at your own risk.',
    },
    {
      heading: 'Use Real Contact Details for Important Accounts',
      body: 'For banking, payment apps, work accounts, government portals, healthcare, or any account you want to keep securely over time, always use your own private email address and personal mobile number.',
    },
  ],
};
