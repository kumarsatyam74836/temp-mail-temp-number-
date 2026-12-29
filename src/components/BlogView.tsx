import { ArrowLeft, ArrowRight, BookOpen, Home } from 'lucide-react';
import { BLOG_POSTS, getBlogPostBySlug } from '../content/blogPosts';

interface BlogViewProps {
  slug: string | null;
  onNavigate: (path: string) => void;
}

export function BlogView({ slug, onNavigate }: BlogViewProps) {
  if (slug) {
    const post = getBlogPostBySlug(slug);
    if (!post) {
      return (
        <div className="space-y-4">
          <a
            href="/blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blog');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f1eafd] px-4 text-[14px] font-bold text-[#5b21b6]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Blog</span>
          </a>
          <div className="rounded-[22px] border border-[#e4dcf7] bg-white p-6 text-center">
            <h1 className="text-[20px] font-extrabold text-[#1c1033]">Article not found</h1>
            <p className="mt-2 text-[14.5px] text-[#6d6390]">
              Please browse our full list of safety guides and tutorials on the Blog page.
            </p>
          </div>
        </div>
      );
    }

    const currentIdx = BLOG_POSTS.findIndex((p) => p.slug === post.slug);
    const related = [
      BLOG_POSTS[(currentIdx + 1) % BLOG_POSTS.length],
      BLOG_POSTS[(currentIdx + 2) % BLOG_POSTS.length],
      BLOG_POSTS[(currentIdx + 3) % BLOG_POSTS.length],
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href="/blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blog');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f1eafd] px-4 text-[14px] font-bold text-[#5b21b6] transition hover:bg-[#e7ddfb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Articles</span>
          </a>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e4dcf7] bg-white px-4 text-[14px] font-semibold text-[#5b21b6]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </a>
        </div>

        <article className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
          <p className="text-[12.5px] font-bold uppercase tracking-wide text-[#5b21b6]">
            Safety Guide · {post.readTime}
          </p>
          <h1 className="mt-2 text-[23px] font-extrabold leading-snug text-[#1c1033] sm:text-[26px]">
            {post.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#6d6390]">
            {post.summary}
          </p>

          <div className="mt-6 space-y-6">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-[18px] font-bold leading-snug text-[#1c1033]">
                  {section.heading}
                </h2>
                <div className="mt-2 space-y-3 text-[15.5px] leading-relaxed text-[#3b2f5e]">
                  {section.paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-7 border-t border-[#e4dcf7] pt-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="tm-btn-grad flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(91,33,182,0.22)] transition active:scale-[0.98]"
            >
              <span>Try Temp Mail + Number</span>
              <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
            </a>
          </div>
        </article>

        <section className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd]/70 p-4">
          <h2 className="text-[15px] font-bold text-[#1c1033]">More Guides to Read</h2>
          <div className="mt-3 space-y-2">
            {related.map((item) => (
              <a
                key={item.slug}
                href={`/blog/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/blog/${item.slug}`);
                }}
                className="flex min-h-[48px] items-center justify-between gap-3 rounded-[16px] border border-[#e4dcf7] bg-white px-4 py-2.5 text-left transition hover:bg-[#faf7ff]"
              >
                <span className="text-[14px] font-bold text-[#1c1033]">{item.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#5b21b6]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f1eafd] px-4 text-[14px] font-bold text-[#5b21b6] transition hover:bg-[#e7ddfb]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </a>
      </div>

      <section className="rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-5">
        <div className="flex items-center gap-2 text-[#5b21b6]">
          <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-[13px] font-bold uppercase tracking-wide">
            {BLOG_POSTS.length} Guides
          </span>
        </div>
        <h1 className="mt-1.5 text-[24px] font-extrabold leading-tight text-[#1c1033]">
          Temp Mail + Number Blog
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#3b2f5e]">
          Simple, honest guides on disposable email, spam protection, public phone number risks, and staying safer with OTP codes online.
        </p>
      </section>

      <div className="space-y-3">
        {BLOG_POSTS.map((post, idx) => (
          <a
            key={post.slug}
            href={`/blog/${post.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/blog/${post.slug}`);
            }}
            className="flex flex-col rounded-[20px] border border-[#e4dcf7] bg-white p-4 shadow-[0_2px_10px_rgba(91,33,182,0.04)] transition hover:border-[#c4b5fd] hover:bg-[#faf7ff]"
          >
            <span className="text-[12px] font-bold text-[#5b21b6]">
              Article {idx + 1} · {post.readTime}
            </span>
            <h2 className="mt-1 text-[16.5px] font-bold leading-snug text-[#1c1033]">
              {post.title}
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[#6d6390]">
              {post.summary}
            </p>
            <span className="mt-2.5 inline-flex items-center gap-1 text-[13.5px] font-bold text-[#5b21b6]">
              <span>Read article</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
