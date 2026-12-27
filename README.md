# PRINCE JHA AI REPERTORY

A responsive practitioner workspace for homeopathic case records. The current starter includes practitioner sign-up/sign-in and private patient records. Repertory matching, case analysis, Materia Medica comparison, follow-up tracking and PDF reports are planned development stages—not active clinical features yet.

## Important: use a dedicated Supabase project

Create a **new Supabase project specifically for PRINCE JHA AI REPERTORY**. Do not connect an unrelated AIAPGET study-preparation project. Suggested project name: `prince-jha-ai-repertory`.

## 1. Requirements

- Node.js 20.9+
- npm
- A Supabase project dedicated to this app

## 2. Install dependencies

```bash
npm install
```

## 3. Connect Supabase

In the new Supabase project:

1. Open Project Settings → API Keys (or the project's Connect dialog).
2. Copy the Project URL.
3. Copy the **Publishable key** (it may begin with `sb_publishable_`). A legacy anon key is also supported.
4. In the project root, create `.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Do not put a secret key or service-role key in this file. Never commit `.env.local` to GitHub or share secret credentials in chat.

## 4. Create the database and access policies

1. In Supabase, open SQL Editor → New query.
2. Open `supabase/schema.sql` in this repository.
3. Copy the complete SQL into the query editor and run it.
4. Confirm that the tables and policies are created without errors.

The Phase 1 schema creates practitioner profiles and patient records. Row-level security restricts each practitioner's patient records to that authenticated practitioner.

## 5. Configure authentication

In Supabase → Authentication → Providers, enable Email. Configure email confirmation and allowed redirect URLs for your development and deployed app. Do not use real patient information during initial testing.

## 6. Run the app

```bash
npm run dev
```

Open the forwarded port 3000 preview. Create a test practitioner account and use fictional test data only.

## 7. Deployment

The repository can later be imported into Vercel. Add the two public Supabase environment variables in the hosting provider's environment settings. Free plans have limits and are not a guarantee of free commercial-scale operation.

## 8. Android

The current app is a responsive mobile website. A native Android APK is a later packaging step and requires a separate Android build/signing workflow.

## Roadmap

- Phase 1: practitioner authentication and private patient records.
- Phase 2: structured case-taking, symptom capture and follow-up data model.
- Phase 3: verified repertory dataset and deterministic rubric/remedy calculation.
- Phase 4: AI-assisted symptom extraction and rubric suggestions with source traceability.
- Phase 5: Materia Medica comparison and PDF case/repertorisation reports.
- Phase 6: security review, deployment and Android packaging.

## Clinical safety and privacy

This starter is not a validated medical device and does not provide autonomous diagnosis or prescribing. Repertory data must be public-domain or properly licensed and verified against the named edition. AI suggestions must be reviewed by a qualified practitioner. Before using real patient information, complete consent, privacy, security, backup, retention, deletion and applicable Indian legal reviews. Do not upload real patient data during development.
