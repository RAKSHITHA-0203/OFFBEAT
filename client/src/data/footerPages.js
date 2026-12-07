export const FOOTER_LINK_GROUPS = [
  {
    title: 'Support',
    links: [
      { label: 'Help Center', to: '/help-center' },
      { label: 'Get help with a safety issue', to: '/safety' },
      { label: 'Protection coverage', to: '/protection-coverage' },
      { label: 'Anti-discrimination', to: '/anti-discrimination' },
      { label: 'Disability support', to: '/accessibility' },
      { label: 'Cancellation options', to: '/cancellation-options' },
      { label: 'Report neighbourhood concern', to: '/report-concern' },
    ],
  },
  {
    title: 'Hosting',
    links: [
      { label: 'Host your home', to: '/host' },
      { label: 'Host protection plan', to: '/host/protection' },
      { label: 'Hosting resources', to: '/host/resources' },
      { label: 'Community forum', to: '/community' },
      { label: 'Hosting responsibly', to: '/host/responsibly' },
    ],
  },
  {
    title: 'Offbeat Travel India',
    links: [
      { label: 'Newsroom', to: '/newsroom' },
      { label: 'New features', to: '/features' },
      { label: 'Careers', to: '/careers' },
      { label: 'Investors', to: '/investors' },
      { label: 'Responsible travel', to: '/responsible-travel' },
    ],
  },
];

export const FOOTER_LEGAL_LINKS = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
  { label: 'Sitemap', to: '/sitemap' },
  { label: 'Company details', to: '/company' },
];

export const FOOTER_PAGE_ROUTES = [
  ...FOOTER_LINK_GROUPS.flatMap((group) => group.links),
  ...FOOTER_LEGAL_LINKS,
];

export const APP_SITEMAP_GROUPS = [
  {
    title: 'Explore OFFBEAT',
    links: [
      { label: 'Welcome / sign up', to: '/' },
      { label: 'Home', to: '/home' },
      { label: 'Explore destinations', to: '/explore' },
      { label: 'All destinations', to: '/destinations' },
      { label: 'Travel image collection', to: '/dataset' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { label: 'Log in', to: '/login' },
      { label: 'Create an account', to: '/signup' },
      { label: 'Profile', to: '/account' },
      { label: 'Bookings', to: '/account/bookings' },
      { label: 'Your listings', to: '/account/places' },
      { label: 'Create a listing', to: '/account/places/new' },
    ],
  },
  ...FOOTER_LINK_GROUPS,
  {
    title: 'Policies and company information',
    links: FOOTER_LEGAL_LINKS,
  },
];

export const FOOTER_PAGE_CONTENT = {
  '/help-center': {
    title: 'Help Center',
    eyebrow: 'Support',
    intro:
      'Find practical guidance for accounts, destination discovery, bookings, and hosting. Search the answers below or open a supported area of OFFBEAT.',
    actions: [
      { label: 'Explore destinations', to: '/explore' },
      { label: 'View bookings', to: '/account/bookings' },
      { label: 'Manage your profile', to: '/account' },
    ],
  },
  '/safety': {
    title: 'Get help with a safety issue',
    eyebrow: 'Traveller safety',
    intro:
      'Your immediate safety comes first. OFFBEAT does not operate an emergency hotline or a safety-report service in this project.',
    formType: 'safety',
    sections: [
      {
        title: 'If there is immediate danger',
        body:
          'Contact the local emergency services for your location. Do not wait for this website or use the form below as an emergency response channel. No OFFBEAT safety contact is configured here.',
      },
      {
        title: 'Before you travel',
        items: [
          'Confirm travel, check-in, and local contact details directly with the relevant host or provider.',
          'Share your itinerary with someone you trust and keep essential documents accessible.',
          'Follow current local advisories and respect site-specific safety instructions.',
        ],
      },
    ],
  },
  '/protection-coverage': {
    title: 'Protection coverage',
    eyebrow: 'Support',
    intro:
      'The current OFFBEAT project does not describe or provide an insurance policy, trip-protection product, or payment guarantee.',
    sections: [
      {
        title: 'What this means for a booking',
        body:
          'Do not treat an OFFBEAT listing or booking record as proof of insurance or financial protection. Review the terms supplied by the relevant host or provider before making arrangements. The project does not configure a claims process, coverage limits, or eligibility rules.',
      },
      {
        title: 'Need help finding your booking?',
        body:
          'The account area can display bookings created through the app. It currently has no cancellation, refund, or protection-claim workflow.',
        links: [{ label: 'Open bookings', to: '/account/bookings' }],
      },
    ],
  },
  '/anti-discrimination': {
    title: 'Anti-discrimination',
    eyebrow: 'Community standards',
    intro:
      'OFFBEAT aims to make travel discovery welcoming. Treat travellers, hosts, local residents, and service providers with respect.',
    sections: [
      {
        title: 'Respectful conduct',
        items: [
          'Do not exclude, harass, or demean people on the basis of personal characteristics.',
          'Describe listing rules and access requirements clearly and respectfully.',
          'Respect local customs without using them to excuse harm or unequal treatment.',
        ],
      },
      {
        title: 'How to raise a concern',
        body:
          'This project has no dedicated discrimination-report endpoint or support contact configured. You can review the safety guidance, but its local-only form does not transmit reports.',
        links: [{ label: 'Review safety guidance', to: '/safety' }],
      },
    ],
  },
  '/accessibility': {
    title: 'Disability support',
    eyebrow: 'Accessibility',
    intro:
      'We want destination and listing information to be useful to more travellers. This page describes what is available in the project without claiming formal accessibility certification.',
    sections: [
      {
        title: 'Using the website',
        items: [
          'Use your browser zoom and operating-system accessibility tools where helpful.',
          'New information pages, menus, FAQs, and report checks use labelled controls and keyboard-operable native elements.',
          'Listing accessibility details depend on the information supplied for each listing; contact the provider directly to confirm specific access needs.',
        ],
      },
      {
        title: 'Requesting assistance',
        body:
          'No dedicated accessibility contact or support-submission endpoint is configured in OFFBEAT. The project has not documented conformance to a formal accessibility standard.',
        links: [{ label: 'Browse help topics', to: '/help-center' }],
      },
    ],
  },
  '/cancellation-options': {
    title: 'Cancellation options',
    eyebrow: 'Bookings',
    intro:
      'OFFBEAT can show bookings in your account, but the current backend has no booking-cancellation endpoint or published refund policy.',
    sections: [
      {
        title: 'What you can do now',
        items: [
          'Open your bookings and review the dates and listing details saved for each trip.',
          'Check any cancellation terms communicated directly by the host or provider.',
          'Contact the provider using details available in your booking arrangement; OFFBEAT does not configure a support contact for cancellation requests.',
        ],
        links: [{ label: 'View my bookings', to: '/account/bookings' }],
      },
      {
        title: 'Refunds and changes',
        body:
          'No refund timelines, fees, or eligibility rules are specified by this project. Changes and cancellations cannot currently be submitted through the OFFBEAT website. Do not consider this page a confirmation that a booking has been cancelled.',
      },
    ],
  },
  '/report-concern': {
    title: 'Report neighbourhood concern',
    eyebrow: 'Community care',
    intro:
      'Use this form to check that concern details are complete. OFFBEAT currently has no neighbourhood-report endpoint, so the form does not send or save a report.',
    formType: 'neighbourhood',
    sections: [
      {
        title: 'What to include',
        items: [
          'Choose the concern category that best fits what you observed.',
          'Describe the issue factually and identify the destination or general location.',
          'Do not include sensitive personal information about yourself or another person.',
        ],
      },
    ],
  },
  '/host': {
    title: 'Host your home',
    eyebrow: 'Hosting on OFFBEAT',
    intro:
      'Share a place with travellers looking for stays and experiences across India. OFFBEAT supports creating and managing listings; listing does not guarantee bookings or income.',
    sections: [
      {
        title: 'Why host on OFFBEAT',
        body:
          'Present your place to travellers exploring India and manage its listing through your account. The platform provides listing and booking workflows, but does not promise a particular number of guests, bookings, or income.',
      },
      {
        title: 'What you need to create a listing',
        items: [
          'Sign in and provide a title, address, description, and nightly price in the existing listing form.',
          'Upload at least five photos and specify a maximum guest count from one to ten.',
          'Keep amenities, house rules, check-in information, and other listing details accurate and current.',
        ],
      },
      {
        title: 'Get started',
        body:
          'Sign in to create a place listing. The existing listing flow is the available host registration action; there is no separate host application process.',
        links: [
          { label: 'Create a listing', to: '/account/places/new' },
          { label: 'Manage listings', to: '/account/places' },
        ],
      },
    ],
  },
  '/host/protection': {
    title: 'Host protection plan',
    eyebrow: 'Hosting',
    intro:
      'OFFBEAT does not currently advertise or implement a host protection plan, insurance coverage, or damage guarantee.',
    sections: [
      {
        title: 'Eligibility and limitations',
        body:
          'Because no plan is configured, there are no supported eligibility criteria, coverage limits, exclusions, or claims process to rely on. Hosts should review their own arrangements and applicable requirements before accepting a booking.',
      },
      {
        title: 'Manage your place',
        links: [{ label: 'Open your listings', to: '/account/places' }],
      },
    ],
  },
  '/host/resources': {
    title: 'Hosting resources',
    eyebrow: 'Hosting',
    intro:
      'Practical starting points for preparing and maintaining an accurate OFFBEAT listing.',
    sections: [
      {
        title: 'Prepare a useful listing',
        items: [
          'Use clear, current photographs and describe the space and its location accurately.',
          'State the amenities, house rules, check-in details, and any access limitations plainly.',
          'Keep prices and availability up to date, and respond to booking questions with specific information.',
        ],
        links: [{ label: 'Create or update a listing', to: '/account/places' }],
      },
      {
        title: 'Welcome guests responsibly',
        items: [
          'Share arrival instructions in advance and explain local norms respectfully.',
          'Keep emergency and safety information accurate; do not imply OFFBEAT provides protection coverage.',
          'Review responsible hosting practices before publishing.',
        ],
        links: [{ label: 'Hosting responsibly', to: '/host/responsibly' }],
      },
    ],
  },
  '/community': {
    title: 'Community forum',
    eyebrow: 'Community',
    intro:
      'The current OFFBEAT application does not include a live community forum, discussion feed, or posting endpoint.',
    sections: [
      {
        title: 'What is available',
        body:
          'You can explore destinations, browse listings, and manage your own account. No community posts are displayed or accepted here, and this page does not pretend otherwise.',
        links: [
          { label: 'Explore destinations', to: '/explore' },
          { label: 'Help Center', to: '/help-center' },
        ],
      },
      {
        title: 'Future community participation',
        body:
          'A live forum would require a backend for accounts, moderation, reporting, and discussion storage. Those capabilities are not configured in this project.',
      },
    ],
  },
  '/host/responsibly': {
    title: 'Hosting responsibly',
    eyebrow: 'Hosting',
    intro:
      'Thoughtful hosting can help guests and local communities share space with care. These are practical guidelines, not a certification or guarantee.',
    sections: [
      {
        title: 'Be clear and considerate',
        items: [
          'Describe your listing honestly, including limitations, accessibility details, and applicable house rules.',
          'Set expectations about noise, shared spaces, waste, water, and check-in before a guest arrives.',
          'Treat guests and neighbours fairly, and respond calmly to concerns.',
        ],
      },
      {
        title: 'Respect place and community',
        items: [
          'Encourage guests to respect local customs, cultural sites, wildlife, and community privacy.',
          'Avoid misleading environmental or cultural claims about a stay or experience.',
          'Follow local rules and seek qualified advice when you are unsure of your responsibilities.',
        ],
      },
    ],
  },
  '/newsroom': {
    title: 'Newsroom',
    eyebrow: 'Offbeat Travel India',
    intro:
      'OFFBEAT is a travel discovery and trip-planning project focused on lesser-known destinations across India.',
    sections: [
      {
        title: 'Announcements',
        body:
          'No newsroom feed, press releases, or dated company announcements are configured in this project. We will not present placeholder announcements as published news.',
      },
      {
        title: 'Explore the product',
        links: [{ label: 'See current features', to: '/features' }],
      },
    ],
  },
  '/features': {
    title: 'New features',
    eyebrow: 'Offbeat Travel India',
    intro:
      'Explore the capabilities currently present in the OFFBEAT application. Some recommendation and assistant features depend on optional services and may use fallbacks when those services are unavailable.',
    sections: [
      {
        title: 'Discover and plan',
        items: [
          'Search and browse destinations, categories, regions, and curated travel imagery.',
          'Open destination details and see similar-place recommendations where available.',
          'Use the travel planner and chatbot for travel ideas; generated suggestions should be independently checked.',
        ],
        links: [
          { label: 'Explore', to: '/explore' },
          { label: 'All destinations', to: '/destinations' },
          { label: 'Image collection', to: '/dataset' },
        ],
      },
      {
        title: 'Stays and accounts',
        items: [
          'Create an account, manage profile information, and browse saved account areas.',
          'Create listings and view bookings through the existing account workflows.',
        ],
        links: [
          { label: 'My profile', to: '/account' },
          { label: 'My bookings', to: '/account/bookings' },
          { label: 'Host a place', to: '/account/places/new' },
        ],
      },
    ],
  },
  '/careers': {
    title: 'Careers',
    eyebrow: 'Offbeat Travel India',
    intro:
      'No job openings or application process are configured in the OFFBEAT project at this time.',
    sections: [
      {
        title: 'Current opportunities',
        body:
          'There are no verified vacancies to list, and no careers contact or application endpoint is configured. This page will not invent roles or accept applications it cannot deliver.',
      },
      {
        title: 'About the project',
        links: [{ label: 'Company details', to: '/company' }],
      },
    ],
  },
  '/investors': {
    title: 'Investors',
    eyebrow: 'Offbeat Travel India',
    intro:
      'This repository describes OFFBEAT as a travel discovery and trip-planning platform. It does not contain verified investor materials or financial disclosures.',
    sections: [
      {
        title: 'Company information',
        body:
          'No registered entity details, funding information, financial figures, investor-relations contact, or investment offering are configured here. Nothing on this page is an investment solicitation or claim about financial performance.',
        links: [{ label: 'Verified project details', to: '/company' }],
      },
    ],
  },
  '/responsible-travel': {
    title: 'Responsible travel',
    eyebrow: 'Offbeat Travel India',
    intro:
      'Travel with curiosity and care for the places and people who make each destination meaningful.',
    sections: [
      {
        title: 'Before and during your trip',
        items: [
          'Learn about local customs and follow guidance at cultural, religious, and natural sites.',
          'Reduce waste, conserve water and energy, and use marked paths where appropriate.',
          'Ask before photographing people or private property, and protect wildlife from disturbance.',
          'Choose local services thoughtfully and describe communities with respect.',
          'Check current travel and safety information from relevant local authorities.',
        ],
      },
      {
        title: 'Planning with OFFBEAT',
        body:
          'Destination information and generated suggestions are starting points, not official travel advisories. Verify details before you travel.',
        links: [{ label: 'Explore destinations', to: '/explore' }],
      },
    ],
  },
  '/privacy': {
    title: 'Privacy',
    eyebrow: 'Privacy information',
    intro:
      'This page describes data handling visible in the current OFFBEAT codebase. It is not a legal privacy notice, and backend retention or deletion procedures are not documented here.',
    sections: [
      {
        title: 'Account and booking information',
        body:
          'Account workflows send a name, email address, and password to the API; the user model hashes passwords before storing them. The frontend stores the returned authentication token and a user profile summary in browser local storage. Booking records include the account and place identifiers, dates, guest count, name, phone number, and price.',
      },
      {
        title: 'Analytics stored by the app',
        body:
          'The frontend stores an analytics session identifier and up to 1,000 recent interaction events in local storage. Events can include the current path, referrer, browser user-agent string, timestamps, and interaction-specific details. The app also attempts to send events to the analytics API; successful requests may update user preference signals.',
      },
      {
        title: 'Your choices and project limitations',
        items: [
          'Clearing the site data in your browser removes locally stored session and analytics data from that browser.',
          'The app provides account update workflows but no account deletion or data-request workflow.',
          'This repository does not specify server-side retention periods, a privacy contact, or a complete data-sharing policy.',
          'Do not enter sensitive personal details into report forms on this site; they are local validation only and are not submitted.',
        ],
      },
    ],
  },
  '/terms': {
    title: 'Terms',
    eyebrow: 'Terms and conditions',
    intro:
      'The project does not contain published contractual terms. This page summarizes current product behavior and limits; it is not legal advice or a substitute for reviewed terms.',
    sections: [
      {
        title: 'Using the website',
        items: [
          'Provide accurate information when creating an account or listing.',
          'Keep account credentials private and use the website lawfully and respectfully.',
          'Destination details, recommendations, and generated travel plans are informational and should be checked independently.',
        ],
      },
      {
        title: 'Listings and bookings',
        body:
          'The app supports listing and booking workflows, but it does not define a published cancellation or refund policy, provide insurance coverage, or guarantee listing availability or outcomes. Confirm arrangements and applicable terms with the relevant provider.',
        links: [
          { label: 'Cancellation options', to: '/cancellation-options' },
          { label: 'Protection coverage', to: '/protection-coverage' },
        ],
      },
      {
        title: 'Formal terms are not configured',
        body:
          'No governing-law clause, dispute process, company registration details, or formal service contract is published in this project. These items require verified business information and appropriate review before being represented as binding terms.',
      },
    ],
  },
  '/sitemap': {
    title: 'Sitemap',
    eyebrow: 'Navigate OFFBEAT',
    intro:
      'Open any of the application routes below. Account-only areas may ask you to sign in.',
  },
  '/company': {
    title: 'Company details',
    eyebrow: 'Offbeat Travel India',
    intro:
      'The project identifies its product as OFFBEAT / OFFBEAT Travel India and describes it as a travel discovery and trip-planning platform for lesser-known destinations across India.',
    sections: [
      {
        title: 'Verified project information',
        items: [
          'The repository contains a React frontend, an Express API, database integrations, and an optional Python recommendation service.',
          'The product includes destination discovery, travel planning, recommendations, a chatbot, user profiles, listings, and booking workflows.',
        ],
      },
      {
        title: 'Details not published in the project',
        body:
          'No verified legal entity name, registered office, registration number, telephone number, support email, or public social account is configured in the repository. These details are intentionally not invented.',
      },
      {
        title: 'Project information',
        links: [{ label: 'View current features', to: '/features' }],
      },
    ],
  },
};

export const HELP_FAQS = [
  {
    category: 'Accounts',
    question: 'How do I create an account or sign in?',
    answer:
      'Use the Log in or Sign up links in the header. The app supports email-based account workflows; Google sign-in depends on its client configuration.',
  },
  {
    category: 'Accounts',
    question: 'Where can I update my profile?',
    answer:
      'Open Profile from your account menu. Profile editing is available after signing in.',
    to: '/account',
    linkLabel: 'Open profile',
  },
  {
    category: 'Discovery',
    question: 'How do I find destinations?',
    answer:
      'Use Explore to search and browse destinations. You can also browse the destination collection and open individual destination details.',
    to: '/explore',
    linkLabel: 'Explore destinations',
  },
  {
    category: 'Recommendations',
    question: 'Are recommendations and travel plans guaranteed?',
    answer:
      'No. Recommendations, chatbot replies, and travel plans are informational suggestions. Some features rely on optional services and may use fallback data; verify current details independently.',
  },
  {
    category: 'Bookings',
    question: 'Where can I see my bookings?',
    answer:
      'Sign in and open Bookings to see records associated with your account.',
    to: '/account/bookings',
    linkLabel: 'View bookings',
  },
  {
    category: 'Bookings',
    question: 'Can I cancel a booking or request a refund on OFFBEAT?',
    answer:
      'The current API does not include a cancellation endpoint or a published refund policy. Check the terms provided by your host or provider; the website cannot confirm a cancellation.',
    to: '/cancellation-options',
    linkLabel: 'Read cancellation options',
  },
  {
    category: 'Hosting',
    question: 'How can I list a place?',
    answer:
      'Sign in and use the existing listing form. Creating a listing does not guarantee bookings or income.',
    to: '/account/places/new',
    linkLabel: 'Create a listing',
  },
  {
    category: 'Support',
    question: 'How do I send a safety or neighbourhood report?',
    answer:
      'The report forms on this site check required fields locally but are not connected to a backend. They do not transmit or store reports. For immediate danger, contact local emergency services.',
    to: '/safety',
    linkLabel: 'Read safety guidance',
  },
];
