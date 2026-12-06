# SprintLabAI

SprintLabAI is a sprint-training and athlete-development application built with React, TypeScript, Vite and Supabase. It brings training plans, session tracking, readiness monitoring, performance results, recovery and nutrition records into one athlete-focused workspace.

## Features

- Athlete authentication and profile management
- Sprint training plans and periodisation
- Daily workout sessions with exercise blocks, completion tracking and session notes
- Readiness scoring based on sleep, energy, soreness, fatigue and motivation
- Performance-result logging, including sprint timing methods
- Recovery and nutrition tracking
- Coaching insights based on readiness and training history
- Progressive web app support for installation on compatible devices

## Technology

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide
- **Backend and database:** Supabase
- **Deployment:** Vercel-compatible Vite build

## Requirements

- Node.js (use a current LTS release)
- npm
- A Supabase project with the SprintLabAI database schema applied

## Local development

1. Clone the repository:

   ```bash
   git clone https://github.com/ryanmwakishaa/SprintLabAI.git
   cd SprintLabAI
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env.local` file in the project root:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```

   Use the Supabase publishable/anon key in the browser app. **Never put a Supabase service-role key or other secret key in a `VITE_*` variable.** Vite exposes those variables to client-side code.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite (normally `http://localhost:5173`).

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript application type check |

Run the checks before pushing changes:

```bash
npm run lint
npm run typecheck
npm run build
```

## Supabase configuration

The application reads these frontend environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Configure the same values in your deployment provider's environment settings. After changing deployment environment variables, trigger a new deployment.

Database schema changes should be applied using the SQL migrations in the `supabase/migrations/` directory. Keep migrations in source control so development, test and production environments can be kept consistent.

## Project structure

```text
src/
  components/   Application screens and reusable UI components
  lib/          Supabase access, application data, coaching logic,
                workout templates, periodisation and shared types
supabase/
  migrations/   Database schema migrations
```

The main application entry point is `src/App.tsx`. The workout execution interface is in `src/components/SessionRunner.tsx`; training data and session operations are managed through `src/lib/data.tsx`.

## Voice Coach development

The planned Voice Coach will add spoken workout briefings, exercise-by-exercise prompts, recovery announcements and two-way athlete conversations.

The initial development target is a **self-hosted prototype**:

- The athlete-facing interface remains in the React application.
- Speech recognition, the language model and speech synthesis run on a development machine or a server we control.
- The browser communicates with that service through a backend interface.
- Athlete training context is provided through controlled application data access.

The exact speech and language models will be selected after checking the development machine's CPU, RAM and GPU/VRAM. No paid OpenAI API dependency is required for this prototype. A later phase can investigate smaller on-device models, subject to iOS browser and hardware limits.

Do not expose model-server credentials, database secrets or private service endpoints in frontend code. For remote testing, use authenticated access and encrypted transport rather than exposing a development server directly to the public internet.

## Equipment-aware coaching

Workout generation must respect each athlete's available equipment. Recommendations should not assume gym access when an athlete has reported that they train without a gym. Any future AI-generated changes should be validated against the athlete's profile, current plan and safety rules before being saved.

## Contributing and commit messages

Use concise, descriptive commit messages that explain the change, for example:

- `docs: add project setup and architecture guide`
- `feat: add spoken workout briefings`
- `fix: respect athlete equipment constraints`
- `refactor: separate voice services from workout runner`

Avoid generic messages such as `update`, `changes` or `imported from bolt`.

## Security

- Keep secrets out of source control.
- Use Supabase Row Level Security policies to protect athlete-specific records.
- Never ship Supabase service-role credentials to the browser.
- Authenticate and authorise access to any self-hosted AI service.
- Avoid storing raw voice recordings unless there is a clear product need and explicit user consent.
