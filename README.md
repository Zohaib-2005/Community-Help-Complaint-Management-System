# Community Help – Complaint Management System

A web platform where residents report local community problems (garbage, broken street lights, blocked drains, water issues) and follow their progress, while an administrator reviews every complaint and updates its status.

Web Technologies **Complex Engineering Problem (CEP)** project, COMSATS University Islamabad, Wah Campus.

## Team

| Name | Reg. No. |
|---|---|
| Zohaib Altaf | FA23-BCE-001 |
| Ahmad Sujad | FA23-BCE-049 |
| Hamza Sardar | FA23-BCE-019 |
| Umer Abdur Rehman | FA23-BCE-054 |

Supervisor: Engr. Riaz H. Junego

## Features

- Responsive landing, About and How-it-works pages
- Citizen registration and login (passwords hashed with bcrypt)
- Submit a complaint with title, category, location and description
- "My complaints" page showing only your own reports and their status
- Admin dashboard with live counts (total / pending / in progress / resolved)
- Admin can change a complaint's status: `Pending` → `In Progress` → `Resolved`
- Database tables and the default admin account are created automatically on first start

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (single page, hash routing) |
| Backend | Node.js, Express 4 |
| Database | PostgreSQL (`pg` driver) |
| Auth | `express-session` cookies, `bcryptjs` |
| Config | `dotenv` |

## Screenshots

| Home | Report an issue |
|---|---|
| ![Home](docs/screenshots/01_home.png) | ![Submit](docs/screenshots/05_submit.png) |

| My complaints | Admin dashboard |
|---|---|
| ![My complaints](docs/screenshots/10_my_complaints_updated.png) | ![Admin](docs/screenshots/09_admin_updated.png) |

More images are in [`docs/screenshots`](docs/screenshots), including the register page and the mobile view.

## How it works

![Architecture](docs/diagrams/architecture.png)

The browser sends JSON with `fetch()` to the Express API. The server checks the session and role, runs parameterised SQL on PostgreSQL and returns JSON.

![Flow](docs/diagrams/flow.png)

### Database

![ER diagram](docs/diagrams/er-diagram.png)

`users` (1) → (many) `complaints`. Deleting a user deletes their complaints (`ON DELETE CASCADE`). `role` is `citizen` or `admin`; `status` is `Pending`, `In Progress` or `Resolved` (CHECK constraints).

### API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account and start session |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/auth/logout` | Public | Log out |
| GET | `/api/auth/me` | Public | Current user or `null` |
| POST | `/api/complaints` | Logged in | Submit a complaint |
| GET | `/api/complaints/mine` | Logged in | Your own complaints |
| GET | `/api/complaints/admin/all` | Admin | All complaints + statistics |
| PATCH | `/api/complaints/:id/status` | Admin | Update a complaint's status |
| GET | `/api/health` | Public | Health check |

## Getting started

### Requirements

- Node.js (LTS)
- PostgreSQL and pgAdmin 4

### Setup

1. In pgAdmin create an **empty** database named `community_help_db` (do not create tables).
2. Copy `.env.example` to `.env` and fill in your PostgreSQL password, port, a session secret and an admin password.
3. Install and run:

   ```bash
   npm install
   npm start
   ```

   On Windows you can instead double-click `START.bat`, which installs packages on first run, opens the browser and starts the server.
4. Open <http://localhost:3000>.

On first start the app creates the tables and one administrator using `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. Register a normal account from the website to try the citizen side.

### Troubleshooting

| Error | Fix |
|---|---|
| `password authentication failed` | Check `DB_PASSWORD` in `.env` |
| `database does not exist` | Create `community_help_db` in pgAdmin |
| `ECONNREFUSED` | Start PostgreSQL and check `DB_HOST` / `DB_PORT` |
| Port 3000 in use | Change `PORT` in `.env` |

## Project structure

```
backend/     server.js, auth.js, complaints.js, db.js
database/    schema.sql (also run automatically at start-up)
frontend/    index.html, app.js, style.css
docs/        screenshots and diagrams used in this README
.env.example template for local settings (copy to .env)
START.bat    Windows launcher
```

## Security notes

- Passwords are stored only as bcrypt hashes; SQL uses placeholders (`$1`, `$2`) against injection; user text is escaped before display.
- Role checks (`requireLogin`, `requireAdmin`) run on the server, not only in the interface.
- This is an educational prototype: sessions live in server memory, the cookie is not `secure`, and there is no CSRF protection or rate limiting. Do not expose it directly to the public internet.

## Limitations and future work

- Database-backed sessions, HTTPS, CSRF tokens and login rate limiting
- Edit / withdraw complaints, admin remarks, photo upload and map location
- Email or SMS notifications when a status changes
- Search, filters, pagination and multiple administrators
