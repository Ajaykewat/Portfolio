# Ajay Kewat — Mobile Product Engineer & Problem Solver

A modern, conversion-focused, modular static site built with **Astro 5** and **Tailwind CSS v4**—designed to showcase problem-solving capabilities, services, shipped mobile apps, and technical case studies rather than a traditional resume.

## Local Development

```bash
npm install
npm run dev
```

Build & verify for production:

```bash
npm run check
npm run build
npm run preview
```

## Scalable Module Architecture

```text
src/
├── content.config.ts        # Zod-validated schemas for Projects & Solutions
├── content/
│   ├── projects/*.md        # Shipped mobile products (Problem → Solution → Outcome)
│   └── works/*.md           # Technical problem-solving deep dives
├── data/
│   ├── modules.ts           # Central Module Registry (controls nav & footer)
│   └── profile.ts           # Value proposition, services, process, skills & contact
├── components/              # Reusable UI (PhoneMockupCard, ProjectCard, Modal, etc.)
├── layouts/                 # BaseLayout with dark/light theme persistence
└── pages/
    ├── index.astro          # Value proposition, services, proof & process
    ├── services/index.astro # Services, deliverables & engagement models
    ├── projects/            # Filterable apps showcase + [slug] breakdowns
    ├── works/               # Filterable engineering solutions + [slug] deep dives
    └── contact/index.astro  # Direct contact + interactive Project Brief Builder
```

### Adding New Content or Modules
- **Add a new shipped app**: Create a `.md` file in `src/content/projects/`.
- **Add a new technical solution**: Create a `.md` file in `src/content/works/`.
- **Add a new service or engagement model**: Edit `src/data/profile.ts`.
- **Add a brand-new module** (e.g., `Blog`, `Testimonials`, `Open Source`): Register it in `src/data/modules.ts` and add its route in `src/pages/<module>/index.astro`.

## Deployment

Pushing to `master` triggers `.github/workflows/static.yml`, which builds `./dist` with `ASTRO_BASE=/Portfolio` and deploys automatically to GitHub Pages.
