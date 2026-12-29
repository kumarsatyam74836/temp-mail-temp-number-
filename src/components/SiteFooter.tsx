interface SiteFooterProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const FOOTER_LINKS = [
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms', path: '/terms' },
  { label: 'Disclaimer', path: '/disclaimer' },
  { label: 'Blog', path: '/blog' },
] as const;

export function SiteFooter({ currentPath, onNavigate }: SiteFooterProps) {
  return (
    <footer className="mt-8 border-t border-[#e4dcf7] pt-5 pb-4 text-center">
      <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        {FOOTER_LINKS.map((link) => {
          const isActive =
            currentPath === link.path ||
            (link.path === '/blog' && currentPath.startsWith('/blog/'));
          return (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.path);
              }}
              className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold transition ${
                isActive
                  ? 'text-[#5b21b6] underline underline-offset-4'
                  : 'text-[#6d6390] hover:text-[#5b21b6]'
              }`}
            >
              {link.label}
            </a>
          );
        })}
      </nav>
      <p className="mt-1 text-[12px] text-[#6d6390]">
        © {new Date().getFullYear()} Temp Mail + Number. Temporary email &amp; public SMS safety utility.
      </p>
    </footer>
  );
}
