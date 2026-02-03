# SDLM - Software Development Logistics Management

A full-stack web application for managing software development projects, tasks, bugs, and team members. Built with React, Node.js, Express, and PostgreSQL.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

## 🚀 Features

- **User Authentication** - JWT-based login/registration with role-based access control
- **Project Management** - Create, update, delete, and track project progress
- **Task Management** - Assign tasks to team members with status tracking
- **Bug Tracking** - Report and manage bugs with priority and severity levels
- **Team Management** - Assign members to projects with specific roles
- **Dashboard** - Overview of projects, tasks, and bugs with statistics
- **Dark Mode** - Elegant midnight blue theme optimized for low-light environments
- **Role-Based Access Control (RBAC)** - Admin, Project Manager, Developer, Designer roles

---

## 📁 Project Structure

```
SDLM/
├── client/                 # React Frontend
├── server/                 # Node.js Backend
├── docker-compose.yml      # Docker configuration
└── package-lock.json       # Root dependencies
```

---

## 🖥️ Frontend (`/client`)

### Source Files (`/client/src`)

| File/Folder | Description |
|-------------|-------------|
| `main.tsx` | Application entry point, renders the React app |
| `App.tsx` | Main app component with React Router setup |
| `App.css` | Global application styles |
| `index.css` | Base CSS styles and resets |

### Pages (`/client/src/pages`)

| File | Description |
|------|-------------|
| `Dashboard.tsx` | Main dashboard with project stats, charts, and overview cards |
| `Projects.tsx` | Project listing with CRUD operations, status management |
| `Tasks.tsx` | Task management with filtering, assignment, and status updates |
| `Bugs.tsx` | Bug tracking with severity, priority, and status management |
| `Team.tsx` | Team member management, project assignments |
| `Login.tsx` | User login form with JWT authentication |
| `Register.tsx` | New user registration form |

### Components (`/client/src/components`)

| Folder | Description |
|--------|-------------|
| `layout/` | Main layout component with sidebar navigation, AppBar |

### Store (`/client/src/store`)

| File | Description |
|------|-------------|
| `store.ts` | Redux store configuration |
| `slices/authSlice.ts` | Authentication state management (login, logout, user info) |

### Theme (`/client/src/theme`)

| File | Description |
|------|-------------|
| `theme.ts` | Material-UI theme with midnight blue color palette |
| `ThemeProvider.tsx` | Theme context provider with dark/light mode toggle |

### Hooks (`/client/src/hooks`)

| File | Description |
|------|-------------|
| `usePermissions.ts` | Custom hook for role-based permission checking |

### Services (`/client/src/services`)

| File | Description |
|------|-------------|
| `api.ts` | Axios instance with base URL and JWT interceptors |

---

## ⚙️ Backend (`/server`)

### Source Files (`/server/src`)

| File | Description |
|------|-------------|
| `server.ts` | Express server setup, middleware, route registration |

### Controllers (`/server/src/controllers`)

| File | Description |
|------|-------------|
| `authController.ts` | Login and registration logic, JWT token generation |
| `projectController.ts` | Project CRUD operations |
| `taskController.ts` | Task CRUD operations with project association |
| `bugController.ts` | Bug CRUD operations with severity tracking |
| `userController.ts` | User management, role updates, project member management |
| `dashboardController.ts` | Dashboard statistics aggregation |
| `commentController.ts` | Comments on tasks and bugs |

### Routes (`/server/src/routes`)

| File | Description |
|------|-------------|
| `auth.ts` | `/api/auth` - Login, register endpoints |
| `projects.ts` | `/api/projects` - Project CRUD endpoints |
| `tasks.ts` | `/api/tasks` - Task CRUD endpoints |
| `bugs.ts` | `/api/bugs` - Bug CRUD endpoints |
| `users.ts` | `/api/users` - User management endpoints (admin only) |
| `dashboard.ts` | `/api/dashboard` - Dashboard data endpoints |
| `comments.ts` | `/api/comments` - Comment endpoints |

### Middleware (`/server/src/middleware`)

| File | Description |
|------|-------------|
| `auth.ts` | JWT authentication middleware, protects routes |
| `rbac.ts` | Role-based access control middleware (authorize, adminOnly, minRole) |

### Config (`/server/src/config`)

| File | Description |
|------|-------------|
| `database.ts` | Prisma client initialization |
| `environment.ts` | Environment variables configuration |

### Database (`/server/prisma`)

| File | Description |
|------|-------------|
| `schema.prisma` | Database schema definition (User, Project, Task, Bug, etc.) |

---

## 🗄️ Database Schema

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    User     │────<│   Project   │────<│    Task     │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                    │
       │                   │                    │
       v                   v                    v
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ProjectMember│     │     Bug     │     │   Comment   │
└─────────────┘     └─────────────┘     └─────────────┘
```

### Main Entities:
- **User** - Users with roles (ADMIN, PROJECT_MANAGER, DEVELOPER, DESIGNER, CLIENT)
- **Project** - Projects with status, progress, and team members
- **Task** - Tasks assigned to users, linked to projects
- **Bug** - Bugs with severity and priority levels
- **ProjectMember** - Many-to-many relationship between users and projects
- **Comment** - Comments on tasks and bugs

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL (or Docker)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Sinanrzk/SDLM.git
cd SDLM
```

2. **Setup the database** (using Docker)
```bash
docker-compose up -d
```

3. **Install server dependencies**
```bash
cd server
npm install
```

4. **Configure environment**
Create `.env` file in `/server`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sdlm"
JWT_SECRET="your-secret-key"
PORT=3000
```

5. **Run database migrations**
```bash
npm run db:push
```

6. **Start the server**
```bash
npm run dev
```

7. **Install client dependencies**
```bash
cd ../client
npm install
```

8. **Start the client**
```bash
npm run dev
```

9. **Access the application**
- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- Database Studio: Run `npm run db:studio` in server folder

---

## 🎨 Theme

The application uses a **Midnight Blue** theme designed for:
- Reduced eye strain in low-light environments
- High contrast for readability
- Modern, sophisticated appearance

**Color Palette:**
- Deep Midnight: `#0a1628`, `#0f2137`, `#152a46`
- Electric Blue: `#2563eb`, `#3b82f6`, `#60a5fa`
- Cool Slate: `#1e293b`, `#334155`, `#475569`

---

## 📝 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and get JWT |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get all projects |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | Get all tasks |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Bugs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bugs` | Get all bugs |
| POST | `/api/bugs` | Create bug |
| PUT | `/api/bugs/:id` | Update bug |
| DELETE | `/api/bugs/:id` | Delete bug |

---

## 🔐 User Roles

| Role | Permissions |
|------|-------------|
| **ADMIN** | Full access to all features |
| **PROJECT_MANAGER** | Manage projects, assign tasks and team members |
| **DEVELOPER** | View/update assigned tasks, report bugs |
| **DESIGNER** | View/update assigned tasks |
| **CLIENT** | View project progress (read-only) |

---

## 🛠️ Technologies Used

### Frontend
- React 18 with TypeScript
- Material-UI (MUI) for components
- Redux Toolkit for state management
- React Router for navigation
- Recharts for data visualization
- Axios for API calls

### Backend
- Node.js with Express
- TypeScript
- Prisma ORM
- PostgreSQL database
- JWT for authentication
- bcrypt for password hashing

### DevOps
- Docker & Docker Compose
- Nodemon for development

---

## 📄 License

This project is for educational purposes.

---

## 👤 Author

**Sinan** - [GitHub](https://github.com/Sinanrzk)
