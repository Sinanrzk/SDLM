<p align="center">
  <h1 align="center">🚀 SDLM — Software Development Logistics Management</h1>
  <p align="center">
    A modern, full-stack project management platform built for software development teams.<br/>
    Manage projects, tasks, bugs, meetings, time-tracking, and team collaboration — all in one place.
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-Express_5-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma_ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/MUI_7-007FFF?style=for-the-badge&logo=mui&logoColor=white" alt="MUI" />
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-api-reference">API Reference</a> •
  <a href="#-database-schema">Database Schema</a> •
  <a href="#-testing">Testing</a> •
  <a href="#-deployment">Deployment</a>
</p>

---

## ✨ Features

### Core Modules

| Module | Description |
|--------|-------------|
| 📊 **Dashboard & Analytics** | Real-time overview with project stats, task/bug summaries, and a conditional welcome banner shown only when pending tasks or open bugs exist (zero counts are omitted). Interactive Recharts dashboards feature balanced, evenly distributed KPI cards, side-by-side task/bug trend charts, workload breakdowns, and work-time analytics. |
| 📁 **Project Management** | Full CRUD with status tracking, priority levels, progress sliders, and member management. New projects always start as `ACTIVE` at `0%` progress; status and progress controls are shown when editing. |
| ✅ **Task Management** | Create, assign, and track tasks with types (`DEVELOPMENT`, `DESIGN`, `TESTING`, `DOCUMENTATION`, `REVIEW`), priorities, statuses, drag-and-drop workflows, and due dates. |
| 🐛 **Bug Tracking** | Report and manage bugs with severity levels, statuses (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `VERIFIED`, `CLOSED`, `WONT_FIX`, `UNRESOLVED`), reproduction steps, expected vs. actual behavior, and environment metadata. |
| ⏱️ **Time Tracking** | Built-in start/stop work timers for tasks and bugs (`TaskWorkLog`, `BugWorkLog`), plus a separate active app-usage heartbeat (`total_app_minutes`) tracking total time each user spends logged in to the platform. |
| 📈 **Performance Insights** | Role-based performance dashboards with evenly aligned full-width layouts. Personal views adapt for QA vs. engineering roles; Team Performance aggregates completed tasks and resolved bugs together as **Tasks Completed** for fair cross-role comparison. |
| 💬 **Project Discussions** | Real-time Socket.IO chat channels scoped per project with **strict member-only access control** on both REST endpoints and WebSocket events (`chat:join`, `chat:send`). Removing a member immediately evicts their socket from the room and updates the UI via `chat:removed`. |
| 📅 **Calendar & Meetings** | FullCalendar view for deadlines/schedules and integrated meeting scheduling (`GOOGLE_MEET` / `ZOOM`) with participant management and notifications. |
| 🔔 **Notifications & Activity** | Real-time Socket.IO notifications, automated cron reminders for overdue tasks/bugs and deadlines, and a comprehensive activity audit trail. |
| 🐙 **GitHub Integration** | Connect repositories per project, track commits, and process webhook events (including local ngrok support). |
| 👥 **Admin Employees & Users** | Admin-only management console (`Users` tab hidden from non-admins; PMs only browse users when assigning project members). Supports Employee ID (`EMP-XXXX`) & Role ID provisioning, role changes (restoring previous role codes when switching back), search (name, email, Employee ID, Role ID), filter by role, **Last Login** date/time with an app logged-hours icon button & detail dialog, and safe user/employee deletion with ownership reassignment. |

### Platform Capabilities

| Feature | Details |
|---------|---------|
| 🔐 **Authentication & Onboarding** | Email/password JWT authentication (`bcryptjs` + access/refresh tokens) paired with **Admin-provisioned Employee ID & Role ID onboarding** before workspace access. |
| 🛡️ **Role-Based Access Control** | Single-source-of-truth role definitions (`Admin`, `Project Manager`, `Developer`, `QA Engineer`, `UI/UX Developer`) enforced across middleware, API controllers, and React routes (`AdminRoute`, `OnboardedRoute`). |
| 🤖 **Automated CRON Jobs** | Scheduled background jobs for deadline reminders, overdue task reminders, and bug reminders. |
| ⚡ **Real-Time Updates** | Socket.IO WebSockets for live presence tracking, targeted notifications, and member-scoped project chat. |
| 🌙 **Dark & Light Themes** | Custom **Midnight Blue** dark theme and clean light mode toggle powered by MUI 7. |
| 🚀 **Performance & UX** | Lazy-loaded pages via React Suspense, skeleton loaders, error boundaries, and responsive desktop/tablet/mobile layouts. |

---

## 🏗️ Architecture

```
SDLM/
├── client/                              # ⚛️  React Frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/                  # MainLayout, ProjectLayout, GlobalTimer
│   │   │   ├── project/                 # GitHubSettings
│   │   │   ├── tasks/                   # WorkTimerPanel
│   │   │   ├── ui/                      # ConfirmDialog
│   │   │   ├── ErrorBoundary.tsx
│   │   │   └── GlobalSearch.tsx
│   │   ├── constants/roles.ts           # Role definitions & permission helpers
│   │   ├── hooks/usePresence.ts         # Socket.IO presence & shared socket client
│   │   ├── pages/                       # Lazy-loaded route pages
│   │   │   ├── Dashboard.tsx            #   ├─ Overview stats & conditional greeting
│   │   │   ├── Analytics.tsx            #   ├─ Org & project analytics charts
│   │   │   ├── Performance/             #   ├─ Personal, Team & Member performance
│   │   │   ├── ProjectDashboard.tsx     #   ├─ Individual project overview
│   │   │   ├── ProjectDiscussion.tsx    #   ├─ Member-scoped real-time chat
│   │   │   ├── Projects.tsx             #   ├─ Project CRUD & quick actions
│   │   │   ├── Tasks.tsx                #   ├─ Task board & work logs
│   │   │   ├── Bugs.tsx                 #   ├─ Bug tracking & verification
│   │   │   ├── Team.tsx                 #   ├─ Project member assignment
│   │   │   ├── UserManagement.tsx       #   ├─ Admin employees, search/filter, delete, app hours
│   │   │   ├── Meetings.tsx             #   ├─ Google Meet / Zoom scheduling
│   │   │   ├── Calendar.tsx             #   ├─ FullCalendar schedules
│   │   │   ├── Activity.tsx             #   ├─ Audit trail
│   │   │   ├── Notifications.tsx        #   ├─ Alerts center
│   │   │   ├── RoleSelect.tsx           #   ├─ Employee ID + Role ID onboarding
│   │   │   ├── Profile.tsx              #   ├─ User profile
│   │   │   └── Login.tsx                #   └─ Email/password sign-in & sign-up
│   │   ├── services/api.ts              # Axios client with JWT interceptors
│   │   ├── store/                       # Redux Toolkit (store + authSlice)
│   │   ├── theme/                       # Custom MUI theme & mode provider
│   │   └── utils/formatDate.ts          # Date & DateTime formatters
│   ├── vercel.json                      # Vercel SPA routing config
│   └── vite.config.ts                   # Vite build configuration
│
├── server/                              # 🟢 Node.js Backend (Express 5)
│   ├── prisma/
│   │   ├── schema.prisma                # 17 models, 12 enums
│   │   └── migrations/                  # Versioned SQL migrations
│   │       ├── 0001_baseline/
│   │       ├── 0002_roles_and_employees/
│   │       └── 0003_user_total_app_minutes/
│   └── src/
│       ├── config/                      # Database & environment config
│       ├── constants/roles.ts           # Role definitions & permission groups
│       ├── controllers/                 # 16 controller modules
│       ├── cron/                        # Deadline, overdue task, and bug reminders
│       ├── middleware/                  # JWT auth, onboarding gate, RBAC guards
│       ├── routes/                      # 16 Express route modules
│       ├── scripts/
│       │   └── bootstrapEmployees.ts    # Backfill Employee & Role IDs for existing users
│       ├── services/employee.ts         # Employee provisioning, ID sequences, role sync
│       ├── websocket/socket.ts          # Socket.IO presence, notifications & gated chat
│       ├── __tests__/                   # Jest unit & integration tests
│       ├── app.ts                       # Express app wiring
│       └── server.ts                    # HTTP + Socket.IO server entry point
│
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.2 | UI library with Suspense & lazy loading |
| TypeScript | 5.9 | End-to-end type safety |
| Material-UI (MUI) | 7.3 | Component library & custom theming |
| Redux Toolkit | 2.11 | Global state management |
| React Router | 7.13 | Client-side routing & protected/admin routes |
| Recharts | 3.7 | Analytics & performance charts |
| FullCalendar | 6.1 | Interactive calendar views |
| `@hello-pangea/dnd` | 18.0 | Drag-and-drop task workflows |
| Axios | 1.13 | HTTP client with JWT interceptors |
| React Hook Form & Yup | 7.71 / 1.7 | Form handling & schema validation |
| Socket.IO Client | 4.8 | Real-time presence, notifications & chat |
| Vite | 7.2 | Build tool & dev server |
| Vitest | 4.1 | Frontend unit testing |

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js + Express | 5.2 | REST API server |
| TypeScript | 5.9 | Strict type safety |
| Prisma ORM | 6.19 | Typed ORM & versioned SQL migrations |
| PostgreSQL | 14+ | Relational database |
| JSON Web Tokens & bcryptjs | 9.0 / 3.0 | JWT auth & password hashing |
| Socket.IO | 4.8 | Real-time WebSocket event server |
| Node-Cron | 4.2 | Background reminder scheduling |
| Helmet / CORS / Morgan | 8.1 / 2.8 / 1.10 | Security headers, CORS & request logging |
| Jest & Supertest | 30.3 / 7.2 | Backend unit & integration tests |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org/))
- **PostgreSQL** 14+ ([download](https://www.postgresql.org/download/))
- **npm** (comes with Node.js)

### 1. Clone the Repository

```bash
git clone https://github.com/Sinanrzk/SDLM.git
cd SDLM
```

### 2. Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` with your environment settings:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/logistics_db
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

Run migrations and start the development server:

```bash
npm run migrate:deploy       # Apply Prisma SQL migrations
npm run bootstrap:employees  # Optional: backfill Employee IDs & Role IDs for existing users
npm run dev                  # Start nodemon dev server
```

> 💡 **Tip:** Run `npm run db:studio` to inspect the database visually in Prisma Studio (`http://localhost:5555`).

### 3. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
```

Edit `client/.env` (match `PORT` from `server/.env`):

```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev      # Start Vite development server
```

### 4. Access the Platform

| Service | URL |
|---------|-----|
| 🌐 Frontend | [http://localhost:5173](http://localhost:5173) |
| ⚙️ Backend API | [http://localhost:5000](http://localhost:5000) *(or your configured `PORT`)* |
| 🗄️ Prisma Studio | [http://localhost:5555](http://localhost:5555) |

---

## 📡 API Reference

All endpoints are prefixed with `/api`. Protected routes require a `Bearer` JWT; routes past onboarding also require a claimed Employee ID + Role ID.

### Auth & User Management

| Resource | Endpoints | Description |
|----------|-----------|-------------|
| **Auth** | `POST /auth/register`, `POST /auth/login` | Email/password registration and JWT sign-in |
| **Onboarding** | `GET /users/profile`, `POST /users/onboarding` | Fetch profile & claim Employee ID + Role ID |
| **App Heartbeat** | `POST /users/heartbeat` | Rate-limited (1/min) active app-usage tracker |
| **Users (Admin & PM)** | `GET /users` | User directory (used by PMs when assigning project members) |
| **Employees (Admin only)** | `GET /users/employees`, `POST /users/employees`, `PUT /users/employees/:employeeId/role`, `DELETE /users/employees/:employeeId` | Provision employees, generate/restore role codes, change roles, or safely delete users/employees |
| **Users (Admin only)** | `PUT /users/:id/role`, `PUT /users/:id/toggle-status`, `DELETE /users/:id` | Legacy role update, activation toggle, and safe deletion |
| **Project Members** | `GET /users/project/:projectId/members`, `POST /users/project/:projectId/members`, `POST /users/project/:projectId/members/bulk`, `PUT /users/project-member/:memberId/role`, `DELETE /users/project-member/:memberId` | Manage project membership & task/bug reassignment |

### Core Modules & Integrations

| Resource | Endpoints | Description |
|----------|-----------|-------------|
| **Dashboard** | `GET /dashboard` | Overview metrics, active projects, top tasks & bugs |
| **Projects** | `GET/POST /projects`, `GET/PUT/DELETE /projects/:id` | Full project lifecycle CRUD (defaults to `ACTIVE` on create) |
| **Tasks** | `/tasks`, `/tasks/:id` | Task CRUD, status updates, assignments & estimates |
| **Bugs** | `/bugs`, `/bugs/:id` | Bug reporting, triage, resolution & verification |
| **Timers** | `/timer/start`, `/timer/stop` | Start/stop task and bug work timers |
| **Analytics** | `/analytics/overview`, `/analytics/tasks-over-time`, `/analytics/bugs-by-severity`, `/analytics/developer-workload`, `/analytics/work-summary` | Org-wide or `?projectId=` scoped analytics |
| **Performance** | `GET /performance/personal`, `GET /performance/team`, `GET /performance/member/:id` | Individual and team metrics (resolved bugs count as completed tasks) |
| **Chat** | `GET/POST /chat/channels`, `DELETE /chat/channels/:channelId`, `GET /chat/channels/:channelId/messages`, `GET /chat/channels/:channelId/members`, `DELETE /chat/channels/:channelId/members/:userId` | Member-scoped project discussion channels |
| **Meetings** | `/meetings` | Schedule and manage Google Meet / Zoom meetings |
| **Notifications** | `/notifications`, `/notifications/unread-count`, `/notifications/mark-all-read` | User alert feed and read state |
| **Activities** | `/activities` | System and project audit logs |
| **Search** | `/search` | Global entity search |
| **GitHub & Commits** | `/github/*`, `/commits/*` | Webhook ingestion and repository commit history |

---

## 🗄️ Database Schema

Built with **Prisma ORM** and **PostgreSQL** (`17` models, `12` enums).

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│     User     │───│   Employee   │───│   RoleCode   │
│ • globalRole │   │ • employeeId │   │ • code       │
│ • lastLogin  │   │ • email      │   │ • role       │
│ • totalApp   │   └──────────────┘   │ • isActive   │
│   Minutes    │                      └──────────────┘
└──────┬───────┘   ┌──────────────┐
       │           │  IdSequence  │ (EMP, ADM, PM, DEV, QA, UIUX counters)
       │           └──────────────┘
       ├──▷ Project ──┬──▷ ProjectMember
       │              ├──▷ Task ──▷ TaskWorkLog
       │              ├──▷ Bug  ──▷ BugWorkLog
       │              ├──▷ ChatChannel ──┬──▷ ChatChannelMember
       │              │                  └──▷ ChatMessage
       │              ├──▷ Meeting ──▷ MeetingParticipant
       │              ├──▷ Commit
       │              └──▷ ActivityLog
       └──▷ Notification
```

> See [`server/prisma/schema.prisma`](server/prisma/schema.prisma) for full model definitions and [`server/prisma/migrations/`](server/prisma/migrations) for SQL migrations.

---

## 🔐 Role-Based Access Control (RBAC)

Roles are managed centrally in `constants/roles.ts` on both client and server:

| Role | Code Prefix | Hierarchy Level | Primary Permissions |
|------|-------------|-----------------|---------------------|
| **Admin** | `ADM` | 100 | Unrestricted platform access. Manages Employees/Users, Employee & Role IDs, role transitions, safe deletions, and views app usage hours. |
| **Project Manager** | `PM` | 50 | Creates/manages projects, assigns members (via `/users` API during assignment), monitors team performance, and views project analytics. The `Users` sidebar tab is hidden for PMs. |
| **Developer** | `DEV` | 25 | Manages assigned tasks/bugs, logs work time, participates in assigned discussions, and views personal performance. |
| **QA Engineer** | `QA` | 25 | Reports and verifies bugs, runs testing tasks, logs work time, participates in assigned discussions, and views QA-tailored personal performance. |
| **UI/UX Developer** | `UIUX` | 25 | Manages design/frontend tasks and bugs, logs work time, participates in assigned discussions, and views personal performance. |

**Channel-Level Chat Privacy:**
- Only explicitly added members (and the channel owner) can view a channel, fetch its messages/members, join its Socket.IO room, or post messages.

---

## 🧪 Testing

```bash
# Backend unit & integration tests (Jest + Supertest)
cd server
npm test

# Frontend unit tests (Vitest + Testing Library)
cd client
npm test
```

---

## 🎨 Theme & Design System

The app ships with both a **Midnight Blue** dark theme and a clean light theme toggle:

- **Deep Midnight** (`#0a1628`): High-contrast dark backdrop
- **Electric Blue** (`#2563eb`): Primary actions and active states
- **Cool Slate** (`#1e293b`): Elevated surfaces and cards

---

## 🌐 Deployment

### Frontend (Vercel)

```bash
cd client
npm run build    # Type-checks and outputs to dist/
```

Configure Vercel environment variables:
- `VITE_API_URL` → Production backend API URL (including `/api`)

### Backend (Render / Node Host)

- **Build:** `npm install && npm run build`
- **Start:** `npm start` (runs `prisma migrate deploy && node dist/server.js`)
- Configure production environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `PORT`).

---

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/impactful-change`
3. **Commit**: `git commit -m 'Added impactful change'`
4. **Push**: `git push origin feature/impactful-change`
5. **Open** a Pull Request

---

## 👤 Author

**Sinan** — [GitHub](https://github.com/Sinanrzk)
