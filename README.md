# PRINCE JHA AI REPERTORY — Phase 1

A responsive Next.js practitioner workspace with Supabase email/password authentication and patient record creation/listing. The repertory, AI analysis, file uploads and prescribing support are roadmap modules, not active features in this Phase 1 starter.

## Requirements
- Node.js 20.9+ (recommended current LTS)
- npm
- Existing Supabase project

## 1. Create the app
```bash
npx create-next-app@latest prince-jha-ai-repertory --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*"
```
If using the supplied source archive, unzip it and open a terminal in the `prince-jha-ai-repertory` folder instead.

## 2. Install dependencies
```bash
npm install
```

## 3. Connect your existing Supabase project
- Open https://supabase.com/dashboard and select your existing `prince-jha-aiapget` project.
- Open Project Settings / API (or the Connect dialog).
- Copy the Project URL and the publishable key.
- Copy `.env.example` to `.env.local` and fill in the two values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Never put a `service_role` or secret key in a `NEXT_PUBLIC_` variable or in browser code. Never share it in chat.

## 4. Create the database tables and security rules
- In Supabase Dashboard, open SQL Editor.
- Create a new query.
- Paste the complete contents of `supabase/schema.sql`.
- Click Run and confirm it completes successfully.

This creates `practitioner_profiles` and `patients` and enables row-level security. Patient rows are restricted to the authenticated practitioner who created them.

## 5. Configure email authentication
- In Supabase Dashboard, open Authentication > Providers > Email.
- Keep Email enabled.
- For quick development, you may disable email confirmation; for any real patient use, keep appropriate email verification enabled and configure SMTP/delivery settings.
- Set the Site URL to your deployed app URL when deploying. For local development, add `http://localhost:3000` to allowed redirect URLs if needed.

## 6. Run locally
```bash
npm run dev
```
Open http://localhost:3000. Create a practitioner account, sign in, and add a test patient using fictional data only.

## 7. Production build check
```bash
npm run build
```

## 8. Deploy the website
Push the project to a private GitHub repository and import it into Vercel. Add the same two environment variables in Vercel Project Settings > Environment Variables, then deploy. Free plans have limits and are not a guarantee of free commercial-scale operation.

## 9. Android
This Phase 1 app is responsive and works in Android Chrome as a mobile website. Native APK packaging is a later step. For a native Android wrapper, install Capacitor and Android Studio on a computer:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "PRINCE JHA AI REPERTORY" "com.princejha.airepertory" --web-dir=out
```
A production Capacitor build needs a static export configuration and a build/export test; do not run the Capacitor commands until that configuration is added in the Android packaging phase. Android Studio is required to compile a signed APK.

## Important
This is a Phase 1 foundation, not a validated medical device or autonomous prescribing system. Do not enter real patient information until consent, privacy notices, security review, backups, data retention and applicable Indian legal requirements have been reviewed. AI-generated rubric suggestions and prescribing decisions must be checked by a qualified practitioner.
