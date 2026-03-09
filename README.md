<p align="center">
  <h1 align="center">🚀 SDLM — Software Development Logistics Management</h1>
  <p align="center">
    A modern, full-stack project management platform built for software development teams.<br/>
    Manage projects, tasks, bugs, and team collaboration — all in one place.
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
| 📊 **Dashboard** | Real-time overview with project stats, task summaries, bug metrics, and interactive Recharts visualizations |
| � **Advanced Analytics** | Deep insights and reporting generated dynamically from project metrics |
| �📁 **Project Management** | Full CRUD with status tracking, priority levels, budget tracking, and progress percentages |
| ✅ **Task Management** | Create, assign, and track tasks with types, story points, subtasks, and time logging |
| 🐛 **Bug Tracking** | Report and manage bugs with severity/priority levels, reproduction steps, expected vs actual behavior, file attachments, and resolution notes |
| 💬 **Real-time Chat** | Integrated project chat rooms using Socket.IO for seamless team communication |
| 🔔 **Notifications & Reminders** | Automated updates for task assignments, bug reports, and scheduled cron jobs |
| 🐙 **GitHub Integration** | Sync repositories, track commits, and listen to webhooks for real-time repository updates |
| 👥 **Team Management** | Assign members to projects with specific roles and track team composition |
| 👤 **User Management** | Admin panel for managing users, roles, and account statuses across the platform |
|  **User Profiles** | Personal profile management with avatar, department, timezone, and contact info |

### Platform Capabilities

| Feature | Details |
|---------|---------|
| 🔐 **Authentication** | JWT-based login/registration + **Google OAuth 2.0** single sign-on |
| 🛡️ **Role-Based Access Control** | Hierarchical role system (Admin → Project Manager → Developer → Tester) with middleware-enforced permissions |
| 🤖 **Automated CRON Jobs** | Scheduled background tasks to trigger overdue task and bug reminders |
| ⚡ **Real-Time Updates** | Socket.IO powered WebSocket connections for live chat, notifications, and data sync |
| 🌙 **Dark Mode** | Elegant midnight blue theme designed for reduced eye strain and modern aesthetics |
| 🚀 **Performance** | Lazy-loaded pages with code splitting via React Suspense for optimized load times |
| 📱 **Responsive Design** | Material-UI based adaptive layouts for desktop, tablet, and mobile |

---

## 🏗️ Architecture

```
SDLM/
├── client/                          # ⚛️  React Frontend (Vite)
│   ├── src/
│   │   ├── components/layout/       # MainLayout with sidebar & AppBar
│   │   ├── hooks/                   # usePermissions (RBAC hook)
│   │   ├── pages/                   # 15 lazy-loaded page components
│   │   │   ├── Dashboard.tsx        #   ├─ Overview stats
│   │   │   ├── Analytics.tsx        #   ├─ Advanced reporting charts
│   │   │   ├── ProjectDashboard.tsx #   ├─ Individual project stats
│   │   │   ├── Chat.tsx             #   ├─ Real-time project chat
│   │   │   ├── Activity.tsx         #   ├─ Activity logs & audit trail
│   │   │   ├── Notifications.tsx    #   ├─ User notifications
│   │   │   ├── Calendar.tsx         #   ├─ Schedule and deadlines
│   │   │   ├── Projects.tsx         #   ├─ Project CRUD & tracking
│   │   │   ├── Tasks.tsx            #   ├─ Task management & filtering
│   │   │   ├── Bugs.tsx             #   ├─ Bug tracking & resolution
│   │   │   ├── Team.tsx             #   ├─ Team assignment & roles
│   │   │   ├── UserManagement.tsx   #   ├─ Admin user management
│   │   │   ├── Profile.tsx          #   ├─ User profile settings
│   │   │   ├── RoleSelect.tsx       #   ├─ New user onboarding
│   │   │   └── Login.tsx            #   └─ Authentication
│   │   ├── services/api.ts          # Axios instance with JWT interceptors
│   │   ├── store/                   # Redux Toolkit (store + authSlice)
│   │   └── theme/                   # MUI theme (midnight blue palette)
│   ├── vercel.json                  # Vercel deployment config
│   └── vite.config.ts               # Vite build configuration
│
├── server/                          # 🟢 Node.js Backend (Express 5)
│   ├── prisma/
│   │   └── schema.prisma           # 12 models, 11 enums
│   └── src/
│       ├── config/                  # Database & environment config
│       ├── controllers/             # 13 controller modules
│       │   ├── githubController.ts  #   ├─ GitHub webhook processing
│       │   ├── analyticsController.ts # ├─ Advanced metrics reporting
│       │   ├── chatController.ts    #   ├─ Real-time messaging hub
│       │   ├── authController.ts    #   ├─ JWT login/register
│       │   ├── projectController.ts #   ├─ Project CRUD
│       │   ├── taskController.ts    #   ├─ Task CRUD
│       │   ├── bugController.ts     #   ├─ Bug CRUD
│       │   ├── notificationController.ts # └─ Web notifications
│       ├── middleware/              # Auth (JWT) & RBAC middleware
│       ├── routes/                  # 7 API route modules
│       ├── websocket/socket.ts      # Socket.IO initialization
│       └── server.ts               # Express app entry point
│
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.2 | UI library with Suspense & lazy loading |
| TypeScript | 5.9 | Type safety |
| Material-UI (MUI) | 7.3 | Component library & theming |
| Redux Toolkit | 2.11 | Global state management |
| React Router | 7.13 | Client-side routing & protected routes |
| Recharts | 3.7 | Data visualization & charts |
| Axios | 1.13 | HTTP client with JWT interceptors |
| React Hook Form | 7.71 | Form handling & validation |
| Yup | 1.7 | Schema validation |
| Socket.IO Client | 4.8 | Real-time WebSocket communication |
| date-fns | 4.1 | Date formatting & manipulation |
| Vite | 7.2 | Build tool & dev server |

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js + Express | 5.2 | REST API server |
| TypeScript | 5.9 | Type safety |
| Prisma ORM | 6.19 | Database ORM & migrations |
| PostgreSQL | — | Relational database |
| JSON Web Tokens | 9.0 | Authentication & session management |
| Google Auth Library | 10.5 | Google OAuth 2.0 integration |
| Socket.IO | 4.8 | Real-time WebSocket server |
| Helmet | 8.1 | HTTP security headers |
| Morgan | 1.10 | HTTP request logging |
| Multer | 2.0 | File upload handling |
| Express Validator | 7.3 | Request validation |

### DevOps & Tooling

| Tool | Purpose |
|------|---------|
| Vercel | Frontend hosting & deployment |
| Render | Backend hosting & deployment |
| Nodemon | Development hot-reload |
| ESLint | Code linting & quality |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org/))
- **PostgreSQL** 14+ ([download](https://www.postgresql.org/download/))
- **npm** (comes with Node.js)
- **Google OAuth Client ID** (optional, for Google sign-in)

### 1. Clone the Repository

```bash
git clone https://github.com/Sinanrzk/SDLM.git
cd SDLM
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `server/.env` with your configuration:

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
# Push database schema
npm run db:push

# Start the development server
npm run dev
```

> 💡 **Tip:** Run `npm run db:studio` to open Prisma Studio — a visual database browser at `http://localhost:5555`

### 3. Frontend Setup

```bash
# Navigate to client directory (from root)
cd client

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID_HERE
```

```bash
# Start the development server
npm run dev
```

### 4. Access the Application

| Service | URL |
|---------|-----|
| 🌐 Frontend | [http://localhost:5173](http://localhost:5173) |
| ⚙️ Backend API | [http://localhost:5000](http://localhost:5000) |
| 🗄️ Prisma Studio | [http://localhost:5555](http://localhost:5555) |

---

## 📡 API Reference

All endpoints are prefixed with `/api`. Protected routes require a Bearer token in the `Authorization` header.

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/register` | ❌ | Register a new user account |
| `POST` | `/login` | ❌ | Login and receive JWT token |
| `POST` | `/google` | ❌ | Authenticate via Google OAuth |

### Projects (`/api/projects`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | ✅ | Get all projects |
| `GET` | `/:id` | ✅ | Get project by ID with members |
| `POST` | `/` | ✅ PM+ | Create a new project |
| `PUT` | `/:id` | ✅ PM+ | Update project details |
| `DELETE` | `/:id` | ✅ PM+ | Delete a project |
| `POST` | `/:id/members` | ✅ PM+ | Add member to project |

### Tasks (`/api/tasks`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | ✅ | Get all tasks (with filters) |
| `GET` | `/:id` | ✅ | Get task details |
| `POST` | `/` | ✅ | Create a new task |
| `PUT` | `/:id` | ✅ | Update task |
| `DELETE` | `/:id` | ✅ | Delete a task |

### Bugs (`/api/bugs`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | ✅ | Get all bugs |
| `GET` | `/:id` | ✅ | Get bug details |
| `POST` | `/` | ✅ | Report a new bug |
| `PUT` | `/:id` | ✅ | Update bug |
| `DELETE` | `/:id` | ✅ | Delete a bug |

### Users (`/api/users`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | ✅ | Get all users |
| `GET` | `/profile` | ✅ | Get current user profile |
| `PUT` | `/profile` | ✅ | Update current user profile |
| `PUT` | `/:id/role` | ✅ Admin | Update user role |
| `DELETE` | `/profile` | ✅ | Delete own account |

### Comments (`/api/comments`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/task/:taskId` | ✅ | Get comments for a task |
| `GET` | `/bug/:bugId` | ✅ | Get comments for a bug |
| `POST` | `/` | ✅ | Add a new comment |
| `DELETE` | `/:id` | ✅ | Delete a comment |

### Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/stats` | ✅ | Get aggregated dashboard statistics |

### Analytics (`/api/analytics`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/projects/status` | ✅ | Get overall project status distribution |
| `GET` | `/tasks/completion` | ✅ | Get task completion trends over time |
| `GET` | `/bugs/resolution` | ✅ | Get bug resolution metrics |

### Chat (`/api/chat`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/:projectId/channels` | ✅ | Get all chat channels for a project |
| `GET` | `/channels/:channelId/messages` | ✅ | Get messages for a specific channel |

### GitHub Integration (`/api/github`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/webhook` | ❌ | Receive webhook events from GitHub |
| `GET` | `/commits/:projectId` | ✅ | Get recent commits for a project |

### Notifications (`/api/notifications`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` | ✅ | Get current user's notifications |
| `PUT` | `/:id/read` | ✅ | Mark a notification as read |
| `PUT` | `/read-all` | ✅ | Mark all notifications as read |

> **Auth Legend:** ❌ = Public, ✅ = Authenticated, PM+ = Project Manager or Admin, Admin = Admin only

---

## 🗄️ Database Schema

The application uses **12 Prisma models** with PostgreSQL:

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│     User     │──┬──▷│   Project    │──┬──▷│     Task     │
│              │  │   │              │  │   │              │
│ • email      │  │   │ • name       │  │   │ • title      │
│ • globalRole │  │   │ • status     │  │   │ • status     │
│ • googleId   │  │   │ • priority   │  │   │ • priority   │
│ • department │  │   │ • budget     │  │   │ • storyPoints│
└──────┬───────┘  │   │ • progress % │  │   │ • subtasks   │
       │          │   └──────┬───────┘  │   └──────┬───────┘
       │          │          │          │          │
       ▼          │          ▼          │          ▼
┌──────────────┐  │   ┌──────────────┐  │   ┌──────────────┐
│ProjectMember │  │   │     Bug      │  │   │   Comment    │
│              │  │   │              │  │   │              │
│ • role       │  │   │ • severity   │  │   │ • content    │
│ • hourlyRate │  │   │ • status     │  │   │ • mentions   │
│ • isActive   │  │   │ • attachments│  │   └──────────────┘
└──────────────┘  │   └──────────────┘  │
                  │                     │
                  ▼                     ▼
           ┌──────────────┐      ┌──────────────┐
           │   TimeLog    │      │  Milestone   │
           │              │      │              │
           │ • hours      │      │ • dueDate    │
           │ • billable   │      │ • status     │
           └──────────────┘      └──────────────┘

           ┌──────────────┐      ┌──────────────┐
           │ Notification │      │ ActivityLog  │
           │              │      │              │
           │ • type       │      │ • action     │
           │ • isRead     │      │ • entityType │
           └──────────────┘      └──────────────┘

           ┌──────────────┐
           │BugAttachment │
           │              │
           │ • fileName   │
           │ • fileUrl    │
           └──────────────┘
```

### Key Enums

| Enum | Values |
|------|--------|
| **Role** | `ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`, `TESTER` |
| **ProjectStatus** | `PLANNING`, `ACTIVE`, `ON_HOLD`, `COMPLETED`, `CANCELLED` |
| **TaskStatus** | `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED`, `BLOCKED` |
| **TaskType** | `DEVELOPMENT`, `DESIGN`, `TESTING`, `DOCUMENTATION`, `REVIEW` |
| **BugSeverity** | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| **BugStatus** | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `VERIFIED`, `CLOSED`, `WONT_FIX`, `UNRESOLVED` |
| **Priority** | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |

---

## 🔐 Role-Based Access Control (RBAC)

SDLM uses a **hierarchical role system** with middleware-enforced permissions:

```
ADMIN (100)
  └─▷ PROJECT_MANAGER (50)
        └─▷ DEVELOPER (25)
              └─▷ DESIGNER (25)
                    └─▷ USER (10)
```

| Role | Level | Permissions |
|------|-------|-------------|
| **Admin** | 100 | Full platform access. Manage users, roles, and all resources |
| **Project Manager** | 50 | Create/manage projects, assign tasks, manage team members |
| **Developer** | 25 | View projects, manage assigned tasks, report and resolve bugs |
| **Designer** | 25 | View projects, manage assigned design tasks |
| **User** | 10 | Basic access, view-only on most resources |

---

## 🎨 Theme & Design

The application features a custom **Midnight Blue** dark theme optimized for developer productivity:

| Token | Color | Usage |
|-------|-------|-------|
| Deep Midnight | `#0a1628` `#0f2137` `#152a46` | Backgrounds & surfaces |
| Electric Blue | `#2563eb` `#3b82f6` `#60a5fa` | Primary actions & accents |
| Cool Slate | `#1e293b` `#334155` `#475569` | Cards, borders & secondary surfaces |

**Design principles:**
- 🌙 Dark-first design for reduced eye strain
- 📐 Consistent spacing and typography via MUI's design system
- ✨ Smooth transitions and loading states (Suspense + skeleton loaders)

---

## 🌐 Deployment

### Frontend → Vercel

The frontend is configured for **Vercel** deployment:

```bash
# From the client directory
npm run build    # Builds to dist/
```

Set these environment variables on Vercel:

| Variable | Value |
|----------|-------|
| `VITE_API_URL` | `https://your-backend.onrender.com/api` |
| `VITE_GOOGLE_CLIENT_ID` | Your Google OAuth Client ID |

### Backend → Render

The backend is configured for **Render** deployment:

| Setting | Value |
|---------|-------|
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Environment** | Node |

Required environment variables on Render:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your PostgreSQL connection string |
| `JWT_SECRET` | Secure random string |
| `JWT_REFRESH_SECRET` | Secure random string |
| `FRONTEND_URL` | `https://your-app.vercel.app` |
| `GOOGLE_CLIENT_ID` | Your Google OAuth Client ID |
| `NODE_ENV` | `production` |
| `PORT` | `5000` |

---

## 📜 Available Scripts

### Client

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `npm run dev` | Start Vite dev server on port 5173 |
| Build | `npm run build` | TypeScript compile + Vite production build |
| Preview | `npm run preview` | Preview production build locally |
| Lint | `npm run lint` | Run ESLint on source files |

### Server

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `npm run dev` | Start with Nodemon (hot-reload) |
| Build | `npm run build` | Compile TypeScript + generate Prisma client |
| Start | `npm start` | Push DB schema + start production server |
| DB Push | `npm run db:push` | Sync Prisma schema with database |
| DB Studio | `npm run db:studio` | Open Prisma Studio GUI |

---

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

---

## 📄 License

This project is for educational purposes.

---

## 👤 Author

**Sinan** — [GitHub](https://github.com/Sinanrzk)

---

