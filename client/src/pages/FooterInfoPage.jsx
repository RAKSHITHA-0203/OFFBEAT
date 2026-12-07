import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  APP_SITEMAP_GROUPS,
  FOOTER_PAGE_CONTENT,
  HELP_FAQS,
} from '@/data/footerPages';
import NotFoundPage from '@/pages/NotFoundPage';

function PageSection({ section }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg backdrop-blur-md sm:p-8">
      <h2 className="text-xl font-medium text-white sm:text-2xl">{section.title}</h2>
      {section.body && (
        <p className="mt-3 leading-7 text-[#E5E7EB]/70">{section.body}</p>
      )}
      {section.items && (
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-[#E5E7EB]/70 marker:text-[#C9A96E]">
          {section.items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
      {section.links && (
        <div className="mt-5 flex flex-wrap gap-3">
          {section.links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex min-h-11 items-center rounded-xl border border-[#C9A96E]/40 px-4 py-2 text-sm font-medium text-[#D4B896] transition hover:border-[#C9A96E] hover:bg-[#C9A96E]/10 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function HelpCenter() {
  const [query, setQuery] = useState('');
  const filteredFaqs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return HELP_FAQS;
    return HELP_FAQS.filter((faq) =>
      `${faq.category} ${faq.question} ${faq.answer}`.toLowerCase().includes(normalizedQuery),
    );
  }, [query]);

  return (
    <section aria-labelledby="faq-heading" className="mt-8">
      <div className="mb-5">
        <h2 id="faq-heading" className="text-2xl font-medium text-white">Frequently asked questions</h2>
        <label htmlFor="faq-search" className="mt-4 block text-sm font-medium text-[#E5E7EB]">
          Search support topics
        </label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search accounts, bookings, hosting..."
          className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/30"
        />
      </div>
      <div className="space-y-3">
        {filteredFaqs.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-xl border border-white/10 bg-white/5 p-4 open:border-[#C9A96E]/40"
          >
            <summary className="cursor-pointer list-none pr-6 font-medium text-white marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A96E]">
              <span className="flex items-start justify-between gap-4">
                <span>
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#C9A96E]">
                    {faq.category}
                  </span>
                  {faq.question}
                </span>
                <span aria-hidden="true" className="text-xl text-[#C9A96E] group-open:rotate-45">+</span>
              </span>
            </summary>
            <p className="mt-4 leading-7 text-[#E5E7EB]/70">{faq.answer}</p>
            {faq.to && (
              <Link
                to={faq.to}
                className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-[#D4B896] underline underline-offset-4 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
              >
                {faq.linkLabel}
              </Link>
            )}
          </details>
        ))}
        {filteredFaqs.length === 0 && (
          <p role="status" className="rounded-xl border border-white/10 bg-white/5 p-5 text-[#E5E7EB]/70">
            No support topics match “{query}”. Try another search term.
          </p>
        )}
      </div>
    </section>
  );
}

function ReportForm({ type }) {
  const [validationMessage, setValidationMessage] = useState('');
  const isSafetyReport = type === 'safety';
  const categories = isSafetyReport
    ? ['Safety incident', 'Unsafe condition', 'Harassment or discrimination', 'Other']
    : ['Noise', 'Waste or litter', 'Safety hazard', 'Environmental concern', 'Other'];

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationMessage(
      'The required details pass local form validation. This report has not been sent or saved because OFFBEAT does not have a report-submission service configured.',
    );
  };

  return (
    <section className="mt-8 rounded-2xl border border-[#C9A96E]/25 bg-[#C9A96E]/5 p-6 sm:p-8">
      <h2 className="text-2xl font-medium text-white">
        {isSafetyReport ? 'Check safety report details' : 'Check neighbourhood concern details'}
      </h2>
      <p className="mt-2 leading-7 text-[#E5E7EB]/70">
        This form validates required fields in your browser only. Do not include sensitive personal information.
        No report will be transmitted or stored.
      </p>
      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor={`${type}-category`} className="block text-sm font-medium text-white">
            Category <span aria-hidden="true" className="text-[#C9A96E]">*</span>
          </label>
          <select
            id={`${type}-category`}
            name="category"
            required
            defaultValue=""
            className="mt-2 w-full rounded-xl border border-white/15 bg-[#111827] px-4 py-3 text-white focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/30"
          >
            <option value="" disabled>Select a category</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${type}-location`} className="block text-sm font-medium text-white">
            {isSafetyReport ? 'Destination or location' : 'Destination or neighbourhood'}
            <span aria-hidden="true" className="text-[#C9A96E]"> *</span>
          </label>
          <input
            id={`${type}-location`}
            name="location"
            type="text"
            minLength={2}
            maxLength={160}
            required
            autoComplete="off"
            placeholder="Enter a destination or general location"
            className="mt-2 w-full rounded-xl border border-white/15 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/30"
          />
        </div>
        <div>
          <label htmlFor={`${type}-description`} className="block text-sm font-medium text-white">
            What happened or what did you notice?
            <span aria-hidden="true" className="text-[#C9A96E]"> *</span>
          </label>
          <textarea
            id={`${type}-description`}
            name="description"
            minLength={20}
            maxLength={2000}
            required
            placeholder="Describe the concern in at least 20 characters."
            className="mt-2 min-h-36 w-full rounded-xl border border-white/15 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/30"
          />
          <p className="mt-1 text-xs text-[#E5E7EB]/50">20–2,000 characters.</p>
        </div>
        <div>
          <label htmlFor={`${type}-email`} className="block text-sm font-medium text-white">
            Email address (optional; not sent)
          </label>
          <input
            id={`${type}-email`}
            name="email"
            type="email"
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-white/15 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/30"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-r from-[#C9A96E] to-[#D4B896] px-6 py-3 font-semibold text-[#0B1220] transition hover:from-[#D4B896] hover:to-[#E0C5A0] focus:outline-none focus:ring-2 focus:ring-[#D4B896] focus:ring-offset-2 focus:ring-offset-[#0B1220]"
        >
          Check details locally
        </button>
        {validationMessage && (
          <p role="status" aria-live="polite" className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 leading-6 text-amber-100">
            {validationMessage}
          </p>
        )}
      </form>
    </section>
  );
}

function Sitemap() {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-2">
      {APP_SITEMAP_GROUPS.map((group) => (
        <section key={group.title} className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-medium text-white">{group.title}</h2>
          <ul className="mt-4 space-y-2">
            {group.links.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="inline-flex min-h-10 items-center text-[#D4B896] underline-offset-4 hover:text-white hover:underline focus:outline-none focus:ring-2 focus:ring-[#C9A96E]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function FooterInfoPage({ pagePath }) {
  const page = FOOTER_PAGE_CONTENT[pagePath];

  if (!page) return <NotFoundPage />;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-[#E5E7EB]/55">
        <Link to="/home" className="rounded text-[#D4B896] hover:text-white active:text-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]">
          Home
        </Link>
        <span aria-hidden="true" className="mx-2">/</span>
        <span aria-current="page" className="text-[#E5E7EB]/80">{page.title}</span>
      </nav>

      <header className="border-b border-white/10 pb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#C9A96E]">{page.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-light tracking-tight text-white sm:text-5xl">{page.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-[#E5E7EB]/70 sm:text-lg">{page.intro}</p>
        {page.actions && (
          <div className="mt-6 flex flex-wrap gap-3">
            {page.actions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#C9A96E] to-[#D4B896] px-4 py-2 text-sm font-semibold text-[#0B1220] transition hover:from-[#D4B896] hover:to-[#E0C5A0] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#D4B896]"
              >
                {action.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {pagePath === '/help-center' && <HelpCenter />}
      {page.sections && (
        <div className="mt-8 space-y-5">
          {page.sections.map((section) => <PageSection key={section.title} section={section} />)}
        </div>
      )}
      {page.formType && <ReportForm type={page.formType} />}
      {pagePath === '/sitemap' && <Sitemap />}
    </div>
  );
}
