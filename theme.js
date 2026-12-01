/* =====================================================================
   O. ABAYOMI & ASSOCIATES
   Site content engine.

   The whole website reads from window.OA_CONTENT. The admin portal writes
   that same object. Nothing on the page is hard-coded copy any more, so a
   non-technical user can change every word, every number and every label
   from the portal without touching this file or the HTML.
   ===================================================================== */
(function () {
  'use strict';

  var VERSION = 3;

  /* -------------------------------------------------------------------
     DEFAULT CONTENT
     This is the ship-state. It is what the portal reverts to when the
     user presses "Restore the starting text".
     ------------------------------------------------------------------- */
  var DEFAULTS = {
    meta: {
      title: 'O. Abayomi & Associates | Legal Services in Ibadan, Nigeria',
      description: 'O. Abayomi & Associates is an Ibadan law firm offering legal services in litigation, real estate and construction, corporate and commercial law, dispute resolution and notarial practice.',
      themeColourDark: '#0B0A0C',
      themeColourLight: '#F7F3EA'
    },

    brand: {
      name: 'O. Abayomi & Associates',
      descriptor: 'Barristers & Solicitors',
      monogram: 'OA'
    },

    nav: {
      links: [
        { label: 'Home', href: '#home' },
        { label: 'About Us', href: '#firm' },
        { label: 'Services', href: '#practice' },
        { label: 'Our Lawyers', href: '#team' },
        { label: 'Contact', href: '#contact' }
      ],
      cta: 'Speak With a Lawyer',
      ctaHref: '#contact'
    },

    hero: {
      eyebrow: 'O. Abayomi & Associates \u00b7 Barristers & Solicitors',
      eyebrowMobile: 'Ibadan \u00b7 Nigeria',
      titleLine1: 'Experienced legal counsel,',
      titleLine2: 'clear advice.',
      body: 'O. Abayomi & Associates provides legal services to individuals, businesses and institutions. Based in Ibadan, the firm handles litigation, property and construction matters, corporate and commercial work, arbitration, mediation and notarial services. Clients receive practical advice and clear updates throughout their matter.',
      primaryLabel: 'Explore Our Services',
      primaryHref: '#practice',
      secondaryLabel: 'Book a Consultation',
      secondaryHref: '#contact',
      location: 'Ibadan \u00b7 Oyo State \u00b7 Nigeria',
      scrollLabel: 'Discover'
    },

    firm: {
      label: 'ABOUT THE FIRM',
      titleLine1: 'Legal support for',
      titleLine2: 'important decisions.',
      subtitle: 'Serving individuals, businesses and institutions in Ibadan, across Nigeria and beyond.',
      body: 'O. Abayomi & Associates is a law firm based in Ibadan, Oyo State. The firm advises and represents individuals, companies and institutions in a range of legal matters, including litigation, real estate and construction, corporate and commercial law, dispute resolution and notarial practice.',
      body2: 'Whether you need advice before taking action, assistance with a transaction or representation in a dispute, the firm works with you to understand the issue and explain the available options. Its lawyers handle matters in Oyo State and other parts of Nigeria, and also assist clients living abroad.',
      meta: [
        { label: 'Office', value: 'Emi Abata Legal Heritage Building|Ibadan, Oyo State' },
        { label: 'Telephone', value: '+234 703 939 5019' },
        { label: 'Managing Counsel', value: 'Olusegun Abayomi, Esq.' }
      ]
    },

    practice: {
      label: 'OUR SERVICES',
      titleLine1: 'How we can',
      titleLine2: 'assist you.',
      subtitle: 'Legal advice and representation across five key areas of practice.',
      items: [
        {
          title: 'Litigation',
          description: 'The firm represents clients in civil and criminal cases, as well as matrimonial matters. Services include legal advice, preparation of court documents, applications, trial representation and enforcement of judgments. Clients are kept informed about the progress of their cases and the steps available to them.',
          pills: ['Civil Litigation', 'Criminal Litigation', 'Matrimonial Matters']
        },
        {
          title: 'Real Estate & Construction Law',
          description: 'The firm assists with property transactions and disputes, including property purchases, title searches, title documentation, Governor\u2019s Consent, leases and tenancy matters. It also prepares and reviews construction and development agreements and advises on land and property disputes.',
          pills: []
        },
        {
          title: 'Arbitration & Mediation',
          description: 'Not every disagreement needs to be decided in court. The firm assists clients with negotiation, mediation and arbitration, where these processes are suitable. It also advises clients who are already involved in court proceedings and are considering whether some or all of the issues can be resolved by agreement.',
          pills: []
        },
        {
          title: 'Notary Services',
          description: 'The firm provides notarial services, including the attestation and certification of documents for use in Nigeria and abroad. These may include powers of attorney, affidavits, statutory declarations and instruments of protest.',
          pills: []
        },
        {
          title: 'Corporate & Commercial Law',
          description: 'The firm advises businesses on the legal matters that arise in setting up and running an enterprise, including business registration, commercial agreements, regulatory compliance and day-to-day corporate questions.',
          pills: ['Business Registration', 'Commercial Agreements', 'Regulatory Compliance']
        }
      ]
    },

    why: {
      label: 'WHY WORK WITH US',
      titleLine1: 'A professional approach,',
      titleLine2: 'from start to finish.',
      items: [
        { title: 'Direct access to your lawyer', copy: 'You will know the lawyer responsible for your matter and how to reach the firm for updates. The team works to keep communication clear and ensure you understand the next steps.' },
        { title: 'Clear fees before work begins', copy: 'The firm explains its fees and the basis of its charges before starting work. For matters handled in stages, the relevant fees are outlined in advance. Any additional expenses are discussed with the client as they arise.' },
        { title: 'Support across key legal areas', copy: 'The firm handles litigation, property and construction, corporate and commercial matters, dispute resolution and notarial work. Where a matter involves more than one area, the lawyers work together to address the legal issues involved.' },
        { title: 'Advice and representation', copy: 'The firm provides legal advice and represents clients in court proceedings. Where litigation is required, the lawyers can guide clients through the process, from preparing court documents to trial and enforcement.' },
        { title: 'Serving clients in Nigeria and abroad', copy: 'Based in Ibadan, the firm handles matters in Oyo State and other parts of Nigeria. Clients living outside the state or abroad can contact the firm to discuss their legal needs.' }
      ]
    },

    statement: {
      label: 'OUR APPROACH',
      title: 'Good legal representation begins with clear advice and consistent communication.',
      copy: 'The firm takes time to understand each client\u2019s situation, explain the available options and agree on the next steps. The Managing Counsel reviews matters as they progress, helping the team maintain oversight and keep clients informed.',
      linkLabel: 'Meet Our Lawyers',
      linkHref: '#team'
    },

    dispute: {
      label: 'RESOLVING DISPUTES',
      titleLine1: 'Finding the right way',
      titleLine2: 'forward.',
      subtitle: 'The right approach depends on the circumstances. The firm advises clients on settlement options and court proceedings, with the aim of finding a practical way to resolve each dispute.',
      items: [
        { title: 'Mediation', copy: 'Mediation gives the parties an opportunity to discuss their disagreement with the help of a neutral third party. The aim is to reach an agreement that the parties are willing to accept.' },
        { title: 'Arbitration', copy: 'Arbitration allows the parties to present their positions to an independent arbitrator, who makes a decision known as an award. The process is governed by the parties\u2019 agreement and the applicable law.' },
        { title: 'Litigation', copy: 'Where a dispute cannot be resolved by agreement or another suitable process, the firm represents clients in court. This may involve preparing and filing court documents, presenting the case at trial and taking steps to enforce a judgment.' }
      ]
    },

    capacities: {
      label: 'OUR PROFESSIONAL SERVICES',
      items: ['LEGAL PRACTITIONERS', 'MEDIATORS', 'ARBITRATORS', 'COMPANY SECRETARIES']
    },

    team: {
      label: 'OUR LAWYERS',
      title: 'The people behind your legal support.',
      subtitle: 'Our lawyers work across the firm\u2019s practice areas, combining legal research, preparation, advice and representation. The Managing Counsel provides oversight as matters progress.',
      moreLabel: 'View More',
      lessLabel: 'View Less',
      members: [
        {
          name: 'Olusegun Abayomi, Esq.',
          role: 'Managing Counsel',
          monogram: 'OA',
          bio: 'Founder and Managing Counsel, Olusegun Abayomi leads the firm and oversees its legal work. His practice includes civil and criminal litigation, land and property matters, matrimonial causes and commercial disputes.',
          bioMore: 'Olusegun Abayomi is the founder and Managing Counsel of the firm. His work includes court representation and advice on civil and criminal matters, land and title issues, matrimonial causes and commercial disputes.\n\nHe also leads the firm\u2019s arbitration and mediation work.'
        },
        {
          name: 'Oladipupo Taiwo Paul, Esq.',
          role: 'Head of Chambers',
          monogram: 'OP',
          bio: 'As Head of Chambers, Oladipupo Taiwo Paul coordinates the firm\u2019s administration and day-to-day operations. He helps manage client enquiries, records, scheduling and the movement of matters through the firm.',
          bioMore: 'Oladipupo Taiwo Paul serves as Head of Chambers. He coordinates client intake, records, scheduling and the administration of the firm\u2019s matters.'
        },
        {
          name: 'Oluwatimilehin A. Ogunrinde, Esq.',
          role: 'Associate',
          monogram: 'OO',
          bio: 'Oluwatimilehin A. Ogunrinde is an Associate whose work includes litigation support, trial preparation and court appearances, working with the Managing Counsel on contentious matters.',
          bioMore: 'Oluwatimilehin A. Ogunrinde works with the Managing Counsel on trial preparation and appearances, and coordinates the litigation diary.'
        },
        {
          name: 'Feranmi Victoria Olowe',
          role: 'Associate',
          monogram: 'FO',
          bio: 'Feranmi Victoria Olowe supports the firm through legal research, drafting and file preparation.',
          bioMore: 'Feranmi Victoria Olowe prepares written opinions, pleadings and drafts, and keeps the authorities on a file current as it progresses.'
        }
      ]
    },

    location: {
      label: 'VISIT OUR OFFICE',
      titleLine1: 'Find us in',
      titleLine2: 'Ibadan.',
      subtitle: 'Our office is on Iso Pako Road, opposite Gateway Baptist Church. Visits are by appointment; please contact the firm before coming in.',
      sub: 'The office is located at Emi Abata Legal Heritage Building, Ibadan, Oyo State.',
      marker: 'IBADAN \u00b7 OYO STATE',
      addressLines: ['Emi Abata Legal Heritage Building', 'Opposite Gateway Baptist Church', 'Iso Pako Road', 'Ibadan, Oyo State', 'Nigeria'],
      directionsLabel: 'GET DIRECTIONS',
      directionsHref: 'https://www.google.com/maps/search/?api=1&query=Emi+Abata+Legal+Heritage+Building+Iso+Pako+Road+Ibadan',
      mapQuery: 'O. Abayomi & Associates, Iso Pako Road, Ibadan',
      mapLink: '',
      mapZoom: '16',
      mapLabel: 'OFFICE LOCATION · GOOGLE MAPS',
      mapLinkLabel: 'Open in Google Maps',
      hoursTitle: 'Office Hours',
      openLabel: 'OPEN NOW',
      closedLabel: 'CLOSED NOW',
      hours: [
        { day: 'MONDAY TO THURSDAY', time: '08:00 TO 19:00', opens: '08:00', closes: '19:00', days: [1, 2, 3, 4] },
        { day: 'FRIDAY', time: '08:00 TO 17:00', opens: '08:00', closes: '17:00', days: [5] },
        { day: 'SATURDAY', time: 'CLOSED', opens: '', closes: '', days: [] },
        { day: 'SUNDAY', time: 'CLOSED', opens: '', closes: '', days: [] }
      ]
    },

    contact: {
      label: 'GET IN TOUCH',
      titleLine1: 'How can we help',
      titleLine2: 'with your legal matter?',
      subtitle: 'Call, message or email the firm to discuss your legal needs. The initial conversation is free of charge and handled with discretion.',
      copy: 'A member of the team will review your enquiry and respond using the contact details you provide.',
      email: 'soabayomi2013@gmail.com',
      phone: '+234 703 939 5019',
      phoneLocal: '0703 939 5019',
      whatsapp: '+2347039395019',
      emailLabel: 'EMAIL THE FIRM',
      callLabel: 'CALL',
      whatsappLabel: 'WHATSAPP THE FIRM',
      form: {
        title: 'Send an enquiry',
        nameLabel: 'Your Name',
        namePlaceholder: 'Your full name',
        nameError: 'Please enter your name.',
        phoneLabel: 'Phone Number',
        phonePlaceholder: 'Your phone number',
        phoneError: 'Please enter a valid phone number.',
        emailLabel: 'Email Address',
        emailPlaceholder: 'Your email address',
        emailError: 'Please enter a valid email address.',
        serviceLabel: 'Area of Enquiry',
        serviceDefault: 'Select an area of law',
        serviceError: 'Please select a service.',
        messageLabel: 'How can we help?',
        messagePlaceholder: 'Briefly describe your enquiry',
        messageError: 'Please tell us briefly what you need help with.',
        submitLabel: 'Send Enquiry',
        sendingLabel: 'Sending your enquiry...',
        note: 'Please do not include confidential or privileged information in this initial enquiry. You can discuss sensitive details directly with a lawyer.',
        options: ['Litigation', 'Real Estate & Construction', 'Arbitration & Mediation', 'Corporate & Commercial Law', 'Notary Services', 'Other Enquiry']
      },
      successTitle: 'Thank you for your enquiry.',
      successBody: 'Your message has been received. A member of the firm will respond using the details you provided. If your matter is urgent, please call the office directly.',
      failTitle: 'Your enquiry could not be sent.',
      failBody: 'Please try again or contact the firm directly by phone or WhatsApp.',
      noscriptTitle: 'Contact the firm directly',
      noscriptBody: 'If the enquiry form is unavailable, you can still reach the firm by email, phone or WhatsApp.'
    },

    footer: {
      blurb: 'Legal advice and representation for individuals, businesses and institutions in Ibadan and beyond.',
      navHeading: 'NAVIGATION',
      officeHeading: 'OUR OFFICE',
      contactHeading: 'CONTACT',
      socialHeading: 'FOLLOW THE FIRM',
      socials: [
        { label: 'Instagram', href: 'https://www.instagram.com/o.abayomilawfirm' },
        { label: 'TikTok', href: 'https://www.tiktok.com/@oabayomiandassociates' }
      ],
      hoursLines: ['Monday to Thursday: 8:00 am to 7:00 pm', 'Friday: 8:00 am to 5:00 pm'],
      copyright: '\u00a9 2026 O. Abayomi & Associates. All rights reserved.',
      notice: 'The information on this website is provided for general information only and does not constitute legal advice.',
      barCallLabel: 'Call the Firm',
      barWhatsappLabel: 'WhatsApp'
    },

    access: {
      skipLink: 'Skip to main content',
      menuOpen: 'Open navigation menu',
      menuClose: 'Close navigation menu',
      heroAlt: 'Illustration: a law library with leather-bound reports, a desk and a reading lamp.',
      officeAlt: 'Illustrative photograph of an office interior.'
    }
  };

  /* -------------------------------------------------------------------
     STORAGE
     preview: localStorage, so the portal can be tried before a backend
     live:    Supabase, when the project keys are supplied
     ------------------------------------------------------------------- */
  var KEY = 'oa_content_v3';
  var listeners = [];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function deepMerge(base, patch) {
    if (!patch || typeof patch !== 'object') return base;
    Object.keys(patch).forEach(function (k) {
      var v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        deepMerge(base[k], v);
      } else {
        base[k] = v;
      }
    });
    return base;
  }

  var API = {
    version: VERSION,
    get defaults() { return clone(DEFAULTS); },

    /* current content: stored values layered over the defaults */
    load: function () {
      var out = clone(DEFAULTS);
      try {
        var raw = window.localStorage.getItem(KEY);
        if (raw) deepMerge(out, JSON.parse(raw));
      } catch (e) { /* private mode, or corrupted value: fall back to defaults */ }
      return out;
    },

    /* just the overlay, without the defaults merged in: this is what a
       deploy bakes into the page so it never depends on browser storage */
    overlay: function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },

    key: KEY,

    save: function (content) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(content));
        API.emit(content);
        return true;
      } catch (e) { return false; }
    },

    /* merge a partial patch, e.g. save a single section */
    patch: function (partial) {
      var cur = API.load();
      deepMerge(cur, partial);
      API.save(cur);
      return cur;
    },

    reset: function () {
      try { window.localStorage.removeItem(KEY); } catch (e) {}
      var d = clone(DEFAULTS);
      API.emit(d);
      return d;
    },

    /* build a full standalone HTML file from the current content */
    exportHTML: function (templateHTML) {
      var json = JSON.stringify(API.load());
      var marker = 'window.OA_BOOTSTRAP = null;';
      var inject = 'window.OA_BOOTSTRAP = ' + json + ';';
      if (templateHTML.indexOf(marker) === -1) return templateHTML;
      return templateHTML.replace(marker, inject);
    },

    onChange: function (fn) { listeners.push(fn); },
    emit: function (c) { listeners.forEach(function (fn) { try { fn(c); } catch (e) {} }); }
  };

  window.OA_DEFAULTS = clone(DEFAULTS);
  window.OA = API;
  /* a page that carries its own copy (a published page) always wins over
     leftover browser storage. Local storage is only a convenience for the
     editing preview. */
  window.OA_CONTENT = (window.OA_BOOTSTRAP || API.load());
})();
