# Project Management SaaS

Project Management is a multi-tenant platform for teams that need role-based workspaces, project tracking, and task execution with strong access control. It ships with authentication, invitations, analytics, and scoped permissions so organizations can collaborate safely across clients or departments.

---

## Demo

- Live: [Project Management](https://prajapatiroshan.github.io/project-management)

---

## Highlights

- Google and email authentication
- Multi-workspace, project, and task management
- Role-based access (Owner, Admin, Member) with permissions
- Filters, search, and pagination for performant lists
- Workspace invitations with join flows
- Analytics for projects and tasks
- Built with TypeScript across the stack

---

## Tech Stack

- Frontend: React, Vite, TailwindCSS, Shadcn UI, React Query, React Hook Form, Zod
- Backend: Node.js, Express, MongoDB with Mongoose, Passport (Google OAuth), cookie-based sessions, JWT

---

## Architecture

- Multi-tenancy: workspace-scoped data models with role/permission enforcement
- Data integrity: transactions where supported for membership and project operations
- Validation: client-side and server-side validation using Zod
- Session handling: cookie sessions plus JWT for API access

---

## Getting Started

Prerequisites: Node.js 18+, npm.

Install and run backend:

```sh
cd backend
npm install
npm run dev
```

Install and run frontend:

```sh
cd frontend
npm install
npm run dev
```

Build for production:

```sh
cd backend && npm run build
cd ../frontend && npm run build
```

---

## Key Features

| Area                 | Capability                                       |
| -------------------- | ------------------------------------------------ |
| Authentication       | Google OAuth plus email/password                 |
| Workspace Management | Create, edit, invite members, and assign roles   |
| Project Management   | Manage multiple projects per workspace           |
| Task Management      | CRUD, filters, due dates, priorities, and search |
| Analytics            | Summaries for projects and tasks                 |
| Invitations          | Shareable invite codes for onboarding            |
| Performance          | Pagination and query optimization                |

---

## Contact

- Contact details to be added.
