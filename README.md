<p align="center">
  <h1 align="center">🚀 SDLM — Software Development Logistics Management</h1>
  <p align="center">
    A modern, full-stack project management platform built for software development teams.<br/>
    Manage projects, tasks, bugs, time-tracking, and team collaboration — all in one place.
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
  <a href="#-deployment">Deployment</a>
</p>

---

## ✨ Features

### Core Modules

| Module | Description |
|--------|-------------|
| 📊 **Dashboard & Analytics** | Real-time overview with project stats, task summaries, bug metrics, and interactive Recharts visualizations. Deep insights and reporting generated dynamically. |
| 📁 **Project Management** | Full CRUD with status tracking, priority levels, and progress percentages. Track team composition and roles seamlessly. |
| ✅ **Task Management** | Create, assign, and track tasks with types, story points, subtasks, and deadlines. |
| 🐛 **Bug Tracking** | Report and manage bugs with severity levels, reproduction steps, expected vs actual behavior, and resolution notes. |
| ⏱️ **Time Tracking** | Built-in start/stop work timers for tasks. Automatically generate work logs to track time spent by developers and testers accurately. |
| 📈 **Performance Insights** | Role-based performance dashboards. Private metrics for developers/testers and comprehensive team efficiency analytics for Project Managers and Admins. |
| 💬 **Project Discussions** | Integrated, real-time context-aware chat rooms inside each project dashboard using Socket.IO for seamless team communication. |
| 🔔 **Notifications & Activity** | Automated updates for task assignments, bug reports, scheduled cron reminders, and a comprehensive activity audit trail. |
| 🐙 **GitHub Integration** | Sync repositories natively, track commits, and listen to webhooks for real-time repository updates (including local ngrok support). |
| 👥 **Team & User Management** | Admin panel for managing users, roles. Direct project assignments with access control. Includes rich user profiles. |

### Platform Capabilities

| Feature | Details |
|---------|---------|
| 🔐 **Authentication** | JWT-based login/registration + **Google OAuth 2.0** single sign-on |
| 🛡️ **Role-Based Access Control** | Hierarchical role system (Admin → Project Manager → Developer → Tester) with middleware-enforced routing and API permissions |
| 🤖 **Automated CRON Jobs** | Scheduled background tasks to trigger overdue task and bug reminders |
| ⚡ **Real-Time Updates** | Socket.IO powered WebSocket connections for live project discussions, notifications, and data sync |
| 🌙 **Dark Mode** | Elegant midnight blue theme designed for reduced eye strain and modern SaaS aesthetics |
| 🚀 **Performance** | Lazy-loaded pages with code splitting via React Suspense for highly optimized load times |
| 📱 **Responsive Design** | Material-UI based adaptive layouts for desktop, tablet, and mobile |

---

## 🏗️ Architecture

```
SDLM/
├── client/                          # ⚛️  React Frontend (Vite)
│   ├── src/
│   │   ├── components/layout/       # MainLayout with sidebar & AppBar
│   │   ├── hooks/                   # usePermissions (RBAC hook)
│   │   ├── pages/                   # 15+ lazy-loaded page components
│   │   │   ├── Dashboard.tsx        #   ├─ Overview stats
│   │   │   ├── Analytics.tsx        #   ├─ Advanced reporting charts
│   │   │   ├── Performance/         #   ├─ Role-based KPIs & Performance tracking
│   │   │   ├── ProjectDashboard.tsx #   ├─ Individual project stats
│   │   │   ├── ProjectDiscussion.tsx#   ├─ Real-time in-project chat
│   │   │   ├── Activity.tsx         #   ├─ Activity logs & audit trail
│   │   │   ├── Projects.tsx         #   ├─ Project CRUD & tracking
│   │   │   ├── Tasks.tsx            #   ├─ Task management & time logs
│   │   │   ├── Bugs.tsx             #   ├─ Bug tracking & resolution
│   │   │   ├── ...                  #   └─ Calendar, Team, Profile, etc.
│   │   ├── services/api.ts          # Axios instance with JWT interceptors
│   │   ├── store/                   # Redux Toolkit (store + authSlice)
│   │   └── theme/                   # Custom MUI midnight blue theme
│   ├── vercel.json                  # Vercel deployment config
│   └── vite.config.ts               # Vite build configuration
│
├── server/                          # 🟢 Node.js Backend (Express 5)
│   ├── prisma/
│   │   └── schema.prisma            # 12+ models, 11 enums
│   └── src/
│       ├── config/                  # Database & environment config
│       ├── controllers/             # 14 controller modules
│       │   ├── timerController.ts   #   ├─ Work time tracking & logs
│       │   ├── githubController.ts  #   ├─ GitHub webhook processing
│       │   ├── analyticsController.ts # ├─ Advanced metrics reporting
│       │   ├── chatController.ts    #   ├─ Real-time messaging hub
│       │   ├── ...                  #   └─ Auth, Projects, Tasks, Bugs
│       ├── middleware/              # Auth (JWT) & RBAC middleware
│       ├── routes/                  # Modular API routes
│       ├── websocket/socket.ts      # Socket.IO initialization
│       └── server.ts                # Express app entry point
│
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.2 | UI library with Suspense & lazy loading |
| TypeScript | 5.9 | Type safety and enhanced developer experience |
| Material-UI (MUI) | 7.3 | Component library & custom theming |
| Redux Toolkit | 2.11 | Global state management (Auth, UI state) |
| React Router | 7.13 | Client-side routing & protected routes |
| Recharts | 3.7 | Data visualization, performance charts, and diagrams |
| Axios | 1.13 | HTTP client with seamless JWT interceptors |
| React Hook Form & Yup | 7.71 / 1.7 | Robust form handling & schema validation |
| Socket.IO Client | 4.8 | Real-time WebSocket communication for chat/events |
| Vite | 7.2 | Ultra-fast build tool & dev server |

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js + Express | 5.2 | High-performance REST API server |
| TypeScript | 5.9 | Type safety across the stack |
| Prisma ORM | 6.19 | Modern Database ORM & typed schema migrations |
| PostgreSQL | 14+ | Core relational database |
| JSON Web Tokens | 9.0 | Authentication & session management |
| Google Auth Lib | 10.5 | Google OAuth 2.0 integration |
| Socket.IO | 4.8 | Real-time WebSocket event server |
| Node-Cron | 4.2 | Background task scheduling |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org/))
- **PostgreSQL** 14+ ([download](https://www.postgresql.org/download/))
- **npm** (comes with Node.js)
- **Google OAuth Client ID** (optional, for Google SSO)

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

Edit `server/.env` to include your connections:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/logistics_db
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID_HERE
```

```bash
npm run db:push  # Push the database schema
npm run dev      # Start the development server
```

> 💡 **Tip:** Run `npm run db:studio` to open Prisma Studio (port `5555`) to view the database visually.

### 3. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
```

Edit `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID_HERE
```

```bash
npm run dev      # Start the Vite development server
```

### 4. Access the Platform

| Service | URL |
|---------|-----|
| 🌐 Frontend | [http://localhost:5173](http://localhost:5173) |
| ⚙️ Backend API | [http://localhost:5000](http://localhost:5000) |
| 🗄️ Prisma DB Studio | [http://localhost:5555](http://localhost:5555) |

---

## 📡 API Reference

Endpoints are prefixed with `/api`. Protected routes require a Bearer token.

### Core Resources

| Resource | Endpoints | Description |
|--------|----------|-------------|
| **Auth** | `/auth/register`, `/auth/login`, `/auth/google` | User authentication & OAuth integration |
| **Projects** | `/projects`, `/projects/:id` | Full project lifecycle CRUD |
| **Tasks** | `/tasks`, `/tasks/:id` | Task tracking including type, status, assignments |
| **Bugs** | `/bugs`, `/bugs/:id` | Bug tracking mapped to projects |
| **Users** | `/users`, `/users/profile` | Member directory & profile management |

### System Integrations

| Resource | Endpoints | Description |
|--------|----------|-------------|
| **Timers** | `/timer/start`, `/timer/stop` | Start and stop work sessions for tasks/bugs |
| **Analytics & Perf.**| `/analytics/*`, `/dashboard/stats` | Deep metrics used by the Performance module |
| **Activities** | `/activities` | System-wide audit logs and user activity tracking |
| **Search** | `/search` | Global entity search |
| **Chat** | `/chat/:projectId/channels` | Contextual project discussion channels |
| **GitHub** | `/github/webhook`, `/github/commits` | Source control integration |
| **Notifications** | `/notifications` | Live user alerts module |

---

## 🗄️ Database Schema

The architecture relies on high-relational data modeling using Prisma and PostgreSQL.

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│     User     │──┬──▷│   Project    │──┬──▷│     Task     │
│              │  │   │              │  │   │              │
│ • role       │  │   │ • status     │  │   │ • type       │
│ • department │  │   │ • progress % │  │   │ • priority   │
└──────┬───────┘  │   └──────┬───────┘  │   └──────┬───────┘
       │          │          │          │          │
       │          │          ▼          │          ▼
       ▼          │   ┌──────────────┐  │   ┌──────────────┐
┌──────────────┐  │   │     Bug      │  │   │ TaskWorkLog  │
│ProjectMember │  │   │              │  │   │              │
│              │  │   │ • severity   │  │   │ • duration   │
│ • limits     │  │   │ • status     │  │   └──────────────┘
└──────────────┘  │   └──────┬───────┘  │
                  │          │          │   ┌──────────────┐
                  ▼          ▼          │   │ ChatChannel  │
           ┌──────────────┐ ┌──────────────┐│              │
           │ Notification │ │ BugWorkLog   ││ • project_id │
           │              │ │              │└──────┬───────┘
           │ • type       │ │ • duration   │       │
           └──────────────┘ └──────────────┘       ▼
                                            ┌──────────────┐
           ┌──────────────┐                 │ ChatMessage  │
           │    Commit    │◁─ Github ─      │              │
           │              │                 │ • content    │
           │ • hash       │                 └──────────────┘
           │ • message    │       
           └──────────────┘       ┌──────────────┐
                                  │ ActivityLog  │
                                  │              │
                                  │ • action     │
                                  └──────────────┘
```

**Key Data Relationships:**
- **Users** interact with the system via RBAC, logging time via **WorkLogs**.
- **Projects** serve as the anchor for **Tasks**, **Bugs**, **ChatChannels**, and **Commits**.
- **Time Tracking** acts as a bridge between Users and their assigned Tasks/Bugs.

> See `server/prisma/schema.prisma` for the total data model involving over 12 primary entities and 11 descriptive enums.

---

## 🔐 Role-Based Access Control (RBAC)

SDLM enforces stringent security paradigms:

| Role | Level | Primary Permissions |
|------|-------|-------------|
| **Admin** | 100 | Unrestricted platform access. User and system configuration management. |
| **Project Manager** | 50 | Create projects, view team performance metrics, manage members, full project edit rights. |
| **Developer** | 25 | View projects, manage tasks, log time, report/resolve bugs, view personal performance. |
| **Tester** | 25 | Specialized UI access geared toward reporting bugs and verifying resolutions. |

---

## 🎨 Theme & Design System

The application utilizes a custom **Midnight Blue** dark theme, explicitly curated for developer interfaces:

- **Deep Midnight** (`#0a1628`): Backdrops emphasizing contrast
- **Electric Blue** (`#2563eb`): Primary calls to action and active states
- **Cool Slate** (`#1e293b`): Subtle elevations for interactive cards

**UX Pillars:**
- 🌙 **Eye Strain Reduction**: Dark-first SaaS aesthetics.
- 📐 **Consistency**: Grid-based alignments driven by MUI.
- ✨ **Fluid State**: Skeleton loaders alongside React Suspense for asynchronous rendering gracefully.

---

## 🌐 Deployment

### Frontend (Vercel)

The Vite frontend is pre-configured for Vercel deployment:

```bash
npm run build    # Output to dist/
```
Ensure Vercel environment targets:
- `VITE_API_URL` -> Production backend
- `VITE_GOOGLE_CLIENT_ID` -> Google OAuth Production Client

### Backend (Render / Heroku)

Pre-configured for Node environments:

- **Build**: `npm install && npm run build`
- **Start**: `npm start`
- Inject production keys (`DATABASE_URL`, `JWT_SECRET`, etc.) via dashboard variables.

---

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/impactful-change`
3. **Commit**: `git commit -m 'Added impactful change'`
4. **Push**: `git push origin feature/impactful-change`
5. **Open** a Pull Request

---

## 📄 License

This project is built for educational and portfolio demonstration purposes.

---

## 👤 Author

**Sinan** — [GitHub](https://github.com/Sinanrzk)
