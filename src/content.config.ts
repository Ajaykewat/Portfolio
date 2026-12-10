import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    problemSolved: z.string(),
    summary: z.string(),
    category: z.enum(['FoodTech', 'EdTech', 'Enterprise', 'Logistics']),
    platforms: z.array(z.enum(['Android', 'iOS', 'Web'])).default(['Android', 'iOS']),
    outcome: z.string(),
    status: z.enum(['Published', 'Production', 'Active']).default('Published'),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    techStack: z.array(z.string()),
    highlights: z.array(z.string()),
    accent: z.enum(['cyan', 'indigo', 'emerald', 'amber', 'rose', 'violet']).default('cyan'),
    mockup: z.object({
      appLabel: z.string(),
      screenTitle: z.string(),
      metricLabel: z.string(),
      metricValue: z.string(),
      statusPill: z.string(),
      items: z.array(z.string()).max(3),
    }),
    links: z
      .object({
        playStore: z.string().url().optional(),
        appStore: z.string().url().optional(),
        github: z.string().url().optional(),
        demo: z.string().url().optional(),
      })
      .optional(),
  }),
});

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    problem: z.string(),
    summary: z.string(),
    workType: z.enum(['Architecture', 'Delivery', 'UI/UX Systems', 'Backend & QA']),
    impact: z.string(),
    order: z.number().default(99),
    tags: z.array(z.string()),
    deliverables: z.array(z.string()),
    accent: z.enum(['cyan', 'indigo', 'emerald', 'amber']).default('indigo'),
  }),
});

export const collections = { projects, works };
