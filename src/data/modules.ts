export interface PortfolioModule {
  id: string;
  label: string;
  shortLabel: string;
  href: string;
  description: string;
  badge: string;
  enabled: boolean;
  showInNav: boolean;
  showOnHome: boolean;
  accent: 'cyan' | 'indigo' | 'emerald' | 'amber' | 'rose';
}

/**
 * Central Module Registry
 * -----------------------
 * Add or toggle modules here to automatically update navigation, footer, and home links.
 */
export const portfolioModules: PortfolioModule[] = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    href: '/',
    description: 'Value proposition, problems I solve, featured mobile products, and how I work.',
    badge: 'Start',
    enabled: true,
    showInNav: true,
    showOnHome: false,
    accent: 'cyan',
  },
  {
    id: 'services',
    label: 'Services',
    shortLabel: 'Services',
    href: '/services',
    description: 'What I build, the business bottlenecks I solve, and flexible ways to work together.',
    badge: 'Hire Me',
    enabled: true,
    showInNav: true,
    showOnHome: true,
    accent: 'emerald',
  },
  {
    id: 'projects',
    label: 'Projects',
    shortLabel: 'Projects',
    href: '/projects',
    description: 'Real-world mobile apps engineered across FoodTech, EdTech, Retail & Logistics.',
    badge: 'Shipped Apps',
    enabled: true,
    showInNav: true,
    showOnHome: true,
    accent: 'cyan',
  },
  {
    id: 'works',
    label: 'Solutions',
    shortLabel: 'Solutions',
    href: '/works',
    description: 'Deep-dive technical breakdowns showing how I solve real engineering challenges.',
    badge: 'Case Studies',
    enabled: true,
    showInNav: true,
    showOnHome: true,
    accent: 'indigo',
  },
  {
    id: 'contact',
    label: 'Hire / Contact',
    shortLabel: 'Contact',
    href: '/contact',
    description: 'Tell me what you are building or fixing—let us map out the fastest path to launch.',
    badge: 'Start a Project',
    enabled: true,
    showInNav: true,
    showOnHome: true,
    accent: 'amber',
  },
];

export const navModules = portfolioModules.filter((m) => m.enabled && m.showInNav);
export const hubModules = portfolioModules.filter((m) => m.enabled && m.showOnHome);
