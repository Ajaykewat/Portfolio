export interface SocialLink {
  label: string;
  href: string;
  handle: string;
  icon: 'github' | 'linkedin' | 'mail';
}

export interface ServiceOffer {
  id: string;
  eyebrow: string;
  title: string;
  problem: string;
  solution: string;
  deliverables: string[];
  idealFor: string;
  accent: 'cyan' | 'indigo' | 'emerald' | 'amber';
  icon: string;
}

export interface ProcessStep {
  step: string;
  title: string;
  description: string;
  outcome: string;
  icon: string;
}

export interface SkillPillar {
  category: string;
  valuePitch: string;
  tools: string[];
  icon: string;
}

export interface EngagementModel {
  title: string;
  subtitle: string;
  description: string;
  bestFor: string;
  highlights: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const profile = {
  brandName: 'BuildWithAjay',
  brandMark: 'BWA',
  name: 'Ajay Kewat',
  initials: 'AK',
  role: 'Mobile Product Engineer & Problem Solver',
  tagline: 'I turn complex business bottlenecks into fast, store-ready mobile apps.',
  subheadline:
    'Whether you need a cross-platform iOS & Android product built from scratch, a seamless payment & live-tracking experience, or a broken app rescued and shipped—I engineer practical mobile solutions that users actually love and businesses rely on.',
  availability: 'Available for Select Projects & Consulting',
  location: 'Mumbai, India',
  proofStats: [
    { value: '8+', label: 'Production Apps Shipped', sublabel: 'Live on Play Store & App Store' },
    { value: '2x', label: 'Faster Go-to-Market', sublabel: 'Single codebase for iOS & Android' },
    { value: '4+', label: 'Industries Solved', sublabel: 'FoodTech, EdTech, Retail & Logistics' },
    { value: 'End-to-End', label: 'Zero Hand-Holding', sublabel: 'Architecture → APIs → Store Launch' },
  ],
  contact: {
    email: 'connect.techfactory@gmail.com',
    location: 'Mumbai, India',
    github: 'https://github.com/AjayKewat',
    linkedin: 'https://www.linkedin.com/in/ajay-kewat-a8abaa185/',
  },
  socials: [
    {
      label: 'GitHub',
      href: 'https://github.com/AjayKewat',
      handle: '@AjayKewat',
      icon: 'github',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/ajay-kewat-a8abaa185/',
      handle: 'ajay-kewat',
      icon: 'linkedin',
    },
    {
      label: 'Email',
      href: 'mailto:connect.techfactory@gmail.com',
      handle: 'connect.techfactory@gmail.com',
      icon: 'mail',
    },
  ] as SocialLink[],

  /** Core Problems I Solve & Services I Offer */
  services: [
    {
      id: 'mvp-mobile-apps',
      eyebrow: '0 → 1 Product Build',
      title: 'Cross-Platform iOS & Android Apps',
      problem: 'Building separate native apps doubles your budget, timeline, and maintenance burden.',
      solution:
        'I architect clean, responsive cross-platform mobile apps with native-grade navigation and UI so you launch on both stores from one maintainable codebase.',
      deliverables: [
        'Scalable cross-platform mobile & Redux app architecture',
        'Pixel-accurate UI/UX built with smooth navigation flows',
        'Full Google Play Store & Apple App Store publishing',
      ],
      idealFor: 'Founders & businesses launching a new mobile product',
      accent: 'cyan',
      icon: 'smartphone',
    },
    {
      id: 'commerce-realtime',
      eyebrow: 'Commerce & Real-Time UX',
      title: 'Payments, Orders & Live Tracking Systems',
      problem: 'Drop-offs at checkout and blind delivery states kill customer trust and repeat orders.',
      solution:
        'I engineer reliable payment gateway flows, transparent transaction histories, and synchronized customer-to-partner live status tracking.',
      deliverables: [
        'Resilient payment gateway integration & order states',
        'Real-time push alerts via Firebase Cloud Messaging',
        'Dual-app synchronization (Customer + Partner apps)',
      ],
      idealFor: 'FoodTech, delivery, marketplace & loyalty platforms',
      accent: 'amber',
      icon: 'rocket',
    },
    {
      id: 'business-automation',
      eyebrow: 'Operations & APIs',
      title: 'Business Workflows & Backend Integration',
      problem: 'Manual circulars, scattered spreadsheets, and disconnected databases slow teams down.',
      solution:
        'I connect intuitive mobile workflows directly to .NET MVC APIs and MS SQL Server databases—turning operational chaos into structured mobile clarity.',
      deliverables: [
        'RESTful .NET MVC API development & mobile integration',
        'MS SQL Server (SSMS) data queries & monthly reporting',
        'Role-based dashboards for attendance, tasks & logistics',
      ],
      idealFor: 'Schools, logistics operators & growing B2B teams',
      accent: 'indigo',
      icon: 'layers',
    },
    {
      id: 'rescue-optimization',
      eyebrow: 'Fix, Speed Up & Ship',
      title: 'App Rescue, Debugging & Store Compliance',
      problem: 'Crashes, sluggish screens, messy legacy code, or repeated store rejections stall growth.',
      solution:
        'I dive straight into existing cross-platform, Cordova, or Ionic codebases—isolating root causes, tightening performance, and getting updates approved cleanly.',
      deliverables: [
        'Deep bug troubleshooting, crash fixes & performance tuning',
        'Unit, integration & QA-aligned regression cleanup',
        'Ongoing updates, library upgrades & store compliance fixes',
      ],
      idealFor: 'Teams with an existing app that needs stability & speed',
      accent: 'emerald',
      icon: 'shield',
    },
  ] as ServiceOffer[],

  /** How I Solve Problems — 4-Step Execution Playbook */
  process: [
    {
      step: '01',
      title: 'Diagnose the Real Problem',
      description:
        'Before writing a single line of code, I break down your business goal, user friction points, and technical constraints so we build only what moves the needle.',
      outcome: 'Clear scope & zero wasted engineering',
      icon: 'search',
    },
    {
      step: '02',
      title: 'Architect for Speed & Longevity',
      description:
        'I map clean navigation, predictable state management, and lean API contracts so your app feels fast on day one and stays easy to extend later.',
      outcome: 'Maintainable, future-proof foundation',
      icon: 'layers',
    },
    {
      step: '03',
      title: 'Build, Integrate & Bulletproof',
      description:
        'Clean front-end execution paired with payment gateways, Firebase, REST APIs, and thorough debugging—eliminating edge-case failures before users ever see them.',
      outcome: 'Production-hardened iOS & Android builds',
      icon: 'code',
    },
    {
      step: '04',
      title: 'Ship to Both Stores & Iterate',
      description:
        'I handle signing, store guidelines, Play Store & App Store releases, and rapid post-launch improvements so your product keeps earning strong user ratings.',
      outcome: 'Live apps ready for real customers',
      icon: 'rocket',
    },
  ] as ProcessStep[],

  /** Value-Driven Skills Matrix (Selling Capabilities, Not Resume Bullets) */
  skillPillars: [
    {
      category: 'Cross-Platform Mobile Engineering',
      valuePitch: 'Ship once across iOS and Android without sacrificing responsiveness or polish.',
      tools: ['Cross-Platform Mobile', 'Mobile Navigation', 'JavaScript (ES6+)', 'Ionic', 'Cordova'],
      icon: 'smartphone',
    },
    {
      category: 'Real-Time State, Cloud & Payments',
      valuePitch: 'Keep orders, notifications, and checkout states accurate even on flaky mobile networks.',
      tools: ['Redux', 'Firebase', 'Payment Gateways', 'Push Notifications', 'Analytics SDKs'],
      icon: 'plug',
    },
    {
      category: 'Backend APIs & Data Pipelines',
      valuePitch: 'Bridge mobile screens straight to enterprise databases with zero handoff bottlenecks.',
      tools: ['.NET MVC APIs', 'REST Integrations', 'MS SQL Server (SSMS)', 'JSON Contracts'],
      icon: 'code',
    },
    {
      category: 'Release Engineering & Reliability',
      valuePitch: 'Turn builds into approved store launches backed by clean Git reviews and QA rigor.',
      tools: ['Google Play Store', 'Apple App Store', 'Git Workflows', 'Debugging & QA', 'Performance Tuning'],
      icon: 'shield',
    },
  ] as SkillPillar[],

  /** Ways Clients & Teams Can Work With Ajay */
  engagementModels: [
    {
      title: 'End-to-End App Build',
      subtitle: 'From idea to Play Store & App Store',
      description:
        'Best when you want one reliable engineer to own architecture, mobile UI, API integration, and final store deployment.',
      bestFor: 'New mobile products & MVPs',
      highlights: ['iOS + Android from one codebase', 'API & payment integrations included', 'Full store submission support'],
    },
    {
      title: 'Problem-Solving Sprint',
      subtitle: 'Fix blockers, ship critical features fast',
      description:
        'Bring me in to untangle complex bugs, integrate a payment gateway or live tracking, optimize sluggish screens, or pass store review.',
      bestFor: 'Existing apps with urgent bottlenecks',
      highlights: ['Rapid codebase audit & root-cause fix', 'Clean PRs & peer-review ready code', 'Measurable stability improvements'],
    },
    {
      title: 'Dedicated Product Partner',
      subtitle: 'Ongoing development & feature roadmap',
      description:
        'Work alongside your designers, QA, and stakeholders as an embedded mobile engineer shipping continuous releases and improvements.',
      bestFor: 'Growing product teams & agencies',
      highlights: ['Direct collaboration with UI/UX & QA', 'Predictable release cadence', 'Long-term maintenance & upgrades'],
    },
  ] as EngagementModel[],

  /** Buyer FAQ — Answering Key Questions Upfront */
  faqs: [
    {
      question: 'Can you jump into an existing codebase to fix crashes or finish stalled features?',
      answer:
        'Yes. A large part of my work involves auditing existing mobile codebases, tracing tough bugs or performance bottlenecks, cleaning up unstable state/navigation flows, and getting stalled updates live without forcing an unnecessary rewrite.',
    },
    {
      question: 'Do you handle both Google Play Store and Apple App Store submissions?',
      answer:
        'Yes—end to end. From build signing, bundle IDs, and store compliance requirements to resolving Apple/Google review rejections and shipping clean updates, I handle the entire release pipeline.',
    },
    {
      question: 'Can you also work on the backend APIs and database, or only the mobile app?',
      answer:
        'I work comfortably across the mobile front-end as well as .NET MVC REST APIs, Firebase services, and MS SQL Server (SSMS). That means fewer handoff delays, leaner API payloads, and faster end-to-end debugging.',
    },
    {
      question: 'How fast can we get a first working version in my hands?',
      answer:
        'Focused rescue sprints or feature integrations typically ship within 1–2 weeks. A full cross-platform MVP usually reaches an interactive test build within the first 2–3 weeks, with store-ready delivery in 4–8 weeks depending on scope.',
    },
    {
      question: 'What happens during the free 10-minute App Health Check?',
      answer:
        'Share your live store link, test build, or brief description of what is slowing you down. I review UX friction, performance risks, crash patterns, and store-readiness—and send back a short, practical checklist of what to fix first, with zero obligation.',
    },
    {
      question: 'How do we collaborate and track progress during a project?',
      answer:
        'Clear weekly milestones, clean Git pull requests, and regular installable test builds on your phone so you see real progress instead of status slides. I collaborate smoothly with your designers, QA testers, or directly with you.',
    },
  ] as FaqItem[],
};
