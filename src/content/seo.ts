import { BLOG_POSTS, getBlogPostBySlug } from './blogPosts';

export interface RouteSeo {
  path: string;
  title: string;
  description: string;
}

export const STATIC_ROUTES: RouteSeo[] = [
  {
    path: '/',
    title: 'Temp Mail + Number — Free Temporary Email & Public SMS OTP',
    description:
      'Receive temporary emails and check public SMS OTP messages free with no sign-up. Simple, fast, mobile-first inbox tool.',
  },
  {
    path: '/about',
    title: 'About Us — Temp Mail + Number',
    description:
      'Learn what Temp Mail + Number is, why it was created, how temporary email and public numbers work, and important privacy basics.',
  },
  {
    path: '/contact',
    title: 'Contact Us — Temp Mail + Number',
    description:
      'Send questions or feedback about Temp Mail + Number using our contact page and email placeholder.',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy — Temp Mail + Number',
    description:
      'Read how Temp Mail + Number handles receive-only emails, public SMS visibility, cookies, and Google third-party advertising.',
  },
  {
    path: '/terms',
    title: 'Terms of Use — Temp Mail + Number',
    description:
      'Review the terms of use for Temp Mail + Number, including acceptable use, no OTP guarantees, and user responsibility.',
  },
  {
    path: '/disclaimer',
    title: 'Disclaimer — Temp Mail + Number',
    description:
      'Important disclaimer explaining OTP delivery limits, public number visibility, and using real details for private accounts.',
  },
  {
    path: '/blog',
    title: 'Blog & Safety Guides — Temp Mail + Number',
    description:
      'Read 15 helpful guides on temporary email, spam protection, public phone number risks, OTP safety, and avoiding online scams.',
  },
];

export function getSeoForPath(pathname: string): RouteSeo {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const staticMatch = STATIC_ROUTES.find((r) => r.path === clean);
  if (staticMatch) return staticMatch;

  if (clean.startsWith('/blog/')) {
    const slug = clean.slice('/blog/'.length);
    const post = getBlogPostBySlug(slug);
    if (post) {
      return {
        path: `/blog/${post.slug}`,
        title: `${post.title} — Temp Mail + Number`,
        description: post.metaDescription,
      };
    }
  }

  return STATIC_ROUTES[0];
}

export function getAllSitemapPaths(): string[] {
  return [
    ...STATIC_ROUTES.map((r) => r.path),
    ...BLOG_POSTS.map((p) => `/blog/${p.slug}`),
  ];
}
