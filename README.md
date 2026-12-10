# BuildWithAjay — Mobile Product Engineer & Problem Solver

A modern, conversion-focused, modular static site built with **Astro 5**, **Tailwind CSS v4**, and **Firebase**—designed to showcase problem-solving capabilities, services, shipped mobile apps, and technical case studies.

## Local Development

```bash
npm install
cp .env.example .env   # Add your Firebase Web App keys
npm run dev
```

Build & verify for production:

```bash
npm run check
npm run build
npm run preview
```

## Firebase Analytics, Encrypted Lead Vault & Crash Monitoring (Free Spark Plan)

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/) (enable **Google Analytics** during creation).
2. Add a **Web App** and copy its config values into `.env` (locally) and **Netlify → Site configuration → Environment variables** (`PUBLIC_FIREBASE_*`, see `.env.example`).
3. Enable **Cloud Firestore** in Firebase Console and deploy the hardened rules in `firestore.rules`:
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
   npx -y firebase-tools@latest deploy --only firestore:rules
   ```
4. *(Recommended)* Enable **Firebase App Check** (reCAPTCHA v3) in Firebase Console and set `PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY` in `.env` & Netlify to block automated bots from writing to Firestore.

### What You Get Automatically
- **Visitor Count & Geography ("How Many & Where")**: Firebase Analytics (GA4) tracks visitor counts, countries, cities, devices, referrers, page views, and conversion events (`project_brief_submitted`, `scope_estimator_sent`, `project_quick_inspect`).
- **Website Crash Reporting**: Global browser `error` & `unhandledrejection` handlers log crashes to both Firebase Analytics (`exception` / `web_crash`) and the write-only Firestore `web_crashes` collection (deduplicated & rate-limited per session).
- **Encrypted Form Storage + Email Alerts**: Form submissions are stored in the write-only Firestore `inquiries` collection (TLS 1.3 in transit, AES-256 at rest, zero public read access) and emailed directly via FormSubmit AJAX + Netlify Forms.

## Deployment (Netlify + 3-Branch Workflow)

- `development` → active work
- `uat` → staging/testing
- `live` → production branch auto-deployed by Netlify (`netlify.toml`)
