# Mini TCM Web (Next.js + shadcn/ui + TanStack Query)

Frontend web application for the **Mini Test Case Manager**, built with Next.js App Router, Tailwind CSS, shadcn/ui, TanStack Query, TanStack Table, and Recharts.

## Requirements

- Node.js 20+
- Running instance of `mini-tcm-api` (`php artisan serve` and `php artisan queue:work`)

## Setup

1. **Install dependencies**

   ```bash
   npm install --legacy-peer-deps
   ```

2. **Configure environment**

   ```bash
   cp .env.local.example .env.local
   ```

   Ensure `.env.local` points to your Laravel API:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api
   ```

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Demo Login

Sign in on `/login` with the seeded demo account:

- **Email**: `demo@example.com`
- **Password**: `password`

## Features

- **Dashboard (`/`)**: Live summary stat cards and Recharts bar charts powered by `GET /api/stats`.
- **Components (`/components`)**: Sortable, searchable TanStack Data Table with server-side pagination (`keepPreviousData`) and a **New component** dialog with Laravel `422` validation errors and Sonner toasts.
- **Component Detail (`/components/[id]`)**:
  - Status-filtered test case list (`['test-cases', id, status]`) with color-coded status badges (`Draft`, `Approved`, `Rejected`).
  - Optimistic **Approve** / **Reject** mutations with automatic rollback on failure.
  - **Add**, **Edit**, and confirmed **Delete** (`AlertDialog`) for test cases and components.
  - **Run tests** button that dispatches a queued Laravel job and polls `['run', runId]` every 2 seconds until `passed` or `failed`, alongside a **Run History** table.
- **Auth (`/login`)**: Sanctum SPA cookie-based authentication with automatic redirect and sign-out from the sidebar.
