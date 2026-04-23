# JUET Complaint Portal

JUET Complaint Portal is a web application for college complaint management with three roles: student, employee, and admin.

## Overview

The project is built with Next.js and Supabase:

- Students register, sign in, and submit complaints
- Employees sign in, guide students, and send internal escalation notes to admins
- Admins sign in, filter complaints, review employee notes, and resolve them
- Status flow: `pending` -> `in-progress` -> `resolved` / `rejected`
- Realtime updates are supported for complaint changes

## Role Flow

- **Student**: raises complaints and receives updates from employee/admin.
- **Employee**: reviews complaints, sends student-facing guidance, and sends internal notes to admin.
- **Admin**: monitors all complaints, reviews employee notes, and updates final complaint status/response.

## Tech Stack

- Next.js 15 + React 19
- TypeScript
- Tailwind CSS 4
- Supabase (`auth`, Postgres, row-level security, realtime)
- `@supabase/supabase-js`

## Project Structure

- `app/` - App Router pages and global styles
- `components/` - Auth, student/employee/admin dashboards, setup helper
- `lib/supabase.ts` - Supabase client and shared types
- `db/three-layer-role-migration.sql` - Supabase migration for 3-role workflow and policies

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add environment variables in `.env` (or `.env.local`):

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. Start development server:

   ```bash
   npm run dev
   ```

4. Open:

   [http://localhost:3000](http://localhost:3000)

5. Run DB migration in Supabase SQL Editor:

   - `db/three-layer-role-migration.sql`

6. Create test users (one per role) from signup page:

   - student
   - employee
   - admin

## Supabase Requirements

Configure these in your Supabase project so the app works correctly:

- Enable Email authentication
- Set proper site URL / redirect URLs for local dev (`http://localhost:3000`)
- Create required tables and policies for:
  - `profiles`
  - `complaints`
  - `complaint_messages`
- Keep Row Level Security (RLS) enabled
- Ensure admin users have `role = 'admin'` in `profiles`
- Ensure employee users have `role = 'employee'` in `profiles`
- Enable replication/realtime on `complaints` (recommended)
- Run `db/three-layer-role-migration.sql` in Supabase SQL Editor to enable the employee workflow

## Test Checklist

- Sign up as **student**, raise a complaint.
- Sign up as **employee**, send one message to `student` audience and one to `admin` audience.
- Sign up as **admin**, verify employee note is visible and update complaint status.
- Log back in as student, verify status and employee update are visible.

## Available Scripts

- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run start` - run production build
- `npm run lint` - lint project

## Notes

- This repository intentionally keeps secrets out of source control.
- `.env` is ignored by git.

## License

Private project.
