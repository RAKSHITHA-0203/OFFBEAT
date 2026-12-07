import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, Facebook, Globe2, Instagram, Twitter } from 'lucide-react';
import { FOOTER_LEGAL_LINKS, FOOTER_LINK_GROUPS } from '@/data/footerPages';

const socialLinks = [
  { label: 'Facebook', url: import.meta.env.VITE_SOCIAL_FACEBOOK_URL, Icon: Facebook },
  { label: 'X', url: import.meta.env.VITE_SOCIAL_X_URL, Icon: Twitter },
  { label: 'Instagram', url: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL, Icon: Instagram },
].flatMap(({ label, url, Icon }) => {
  if (!url) return [];
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch (error) {
    console.error(`Ignoring invalid ${label} social URL: expected an absolute HTTP or HTTPS URL.`);
    return [];
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    console.error(`Ignoring invalid ${label} social URL: expected an HTTP or HTTPS URL.`);
    return [];
  }
  return [{ label, url: parsedUrl.toString(), Icon }];
});

function FooterSelector({ id, label, value, note, openMenu, setOpenMenu }) {
  const isOpen = openMenu === id;
  const triggerRef = useRef(null);

  const closeMenu = () => {
    setOpenMenu(null);
    triggerRef.current?.focus();
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={`${id}-menu`}
        onClick={() => setOpenMenu(isOpen ? null : id)}
        onKeyDown={(event) => {
          if (isOpen && event.key === 'Escape') closeMenu();
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-[#E5E7EB] transition hover:text-[#C9A96E] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
      >
        {id === 'language' && <Globe2 aria-hidden="true" className="h-4 w-4" />}
        <span>{value}</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4" />
      </button>
      {isOpen && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-label={label}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeMenu();
          }}
          className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-xl border border-white/10 bg-[#111827] p-3 shadow-xl"
        >
          <button
            type="button"
            role="menuitemradio"
            aria-checked="true"
            onClick={closeMenu}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-white hover:bg-white/10 active:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
          >
            {value}
            <Check aria-hidden="true" className="float-right h-4 w-4 text-[#C9A96E]" />
          </button>
          <p className="px-3 pt-2 text-xs leading-5 text-[#E5E7EB]/55">{note}</p>
        </div>
      )}
    </div>
  );
}

const Footer = () => {
  const [openMenu, setOpenMenu] = useState(null);

  return (
    <footer className="flex w-full justify-center border-t border-white/10 bg-[#0B1220] py-12">
      <div className="flex w-full max-w-7xl flex-col items-start space-y-8 px-6">
        <nav
          aria-label="Footer"
          className="grid w-full grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3"
        >
          {FOOTER_LINK_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col items-start gap-3">
              <h2 className="font-semibold text-white">{group.title}</h2>
              {group.links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="rounded text-left font-light text-[#E5E7EB]/70 decoration-1 underline-offset-4 transition-colors duration-300 hover:text-[#C9A96E] hover:underline active:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="w-full border-t border-white/10" />

        <div className="flex w-full flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 text-sm font-light text-[#E5E7EB]/70 sm:flex-row sm:items-center sm:gap-6">
            <p>&copy; {new Date().getFullYear()} Offbeat Travel India</p>
            <nav aria-label="Legal and company links">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {FOOTER_LEGAL_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="rounded transition-colors hover:text-[#C9A96E] hover:underline active:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start sm:gap-5">
            <FooterSelector
              id="language"
              label="Language selector"
              value="English (IN)"
              note="English (IN) is the only available language. Site-wide translation is not implemented."
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
            />
            <FooterSelector
              id="currency"
              label="Currency selector"
              value="INR"
              note="INR is the only available currency. Currency conversion is not implemented."
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
            />
            {socialLinks.length > 0 && (
              <nav aria-label="Social media" className="flex items-center gap-3">
                {socialLinks.map(({ label, url, Icon }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`OFFBEAT on ${label} (opens in a new tab)`}
                    className="rounded p-2 text-[#E5E7EB]/70 transition hover:text-[#C9A96E] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </a>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
