> [!IMPORTANT]
> ## Work in Progress
>
> SchemaForms is currently paused while still under active development. The main form-building, authentication, publishing, response-management, analytics, security, and CSV-export foundations are implemented.
>
> Development will resume later with email notifications, production deployment, automated testing, and final UI polish.


# SchemaForms

SchemaForms is a production-style form builder SaaS that allows authenticated users to create dynamic forms, configure fields, publish and share forms, collect responses, review submissions, export data, and view basic analytics.

The project uses a Turborepo monorepo with separate web, API, database, service, and tRPC packages.

## Technology stack

- Next.js and React
- TypeScript
- Tailwind CSS
- Shadcn UI
- Express.js
- tRPC
- Drizzle ORM
- PostgreSQL hosted on Neon
- Google OAuth
- Turborepo
- pnpm
- Nodemailer planned for email delivery

## Completed functionality

### Authentication

- Google OAuth sign-in
- Secure session cookies
- Database-backed sessions
- Session expiration and logout
- Owner-scoped form access
- Retry handling for transient database connection failures

### Form builder

- Create and delete forms
- Edit form title and description
- Add, edit, reorder, and remove form fields
- Supported field types:
  - Short text
  - Long text
  - Email
  - Number
  - Single select
  - Multi-select
- Required-field configuration
- Field length and number constraints
- Draft and published form states
- Public and unlisted visibility
- Public form sharing

### Response collection

- Public response submission
- Server-side field validation
- Required-answer validation
- Submission success and error states
- Honeypot bot protection
- Per-form and per-client rate limiting
- Request and answer payload limits
- Form-scoped hashed client identifiers
- Periodic cleanup of expired rate-limit records

### Response management

- Authenticated response inbox
- Paginated response listing
- Individual response detail pages
- Response deletion
- Response counts and empty states
- Navigation between builder, settings, analytics, responses, and public form

### CSV export

- Owner-authenticated CSV export
- Cursor-paginated response fetching
- Streaming CSV output through the Express API
- Backpressure handling
- No fixed response-count export limit
- CSV formula-injection protection
- Safe generated filenames

### Analytics

- Total response count
- Per-field answer counts
- Basic analytics interface
- Links between analytics and response management

### Public discovery

- Explore page for published public forms
- Bounded pagination
- Public and unlisted visibility enforcement

## Current architecture

```text
apps/web
  Next.js frontend and server-rendered pages

apps/api
  Express API, authentication routes, tRPC transport, and CSV streaming

packages/trpc
  Shared API contracts, procedures, validation, and authorization

packages/database
  Drizzle models, migrations, and PostgreSQL connection

packages/services
  Authentication and future email services

packages/logger
  Shared application logging