# doIT

A full-stack, minimal task and to-do manager built with React, Vite, Express, and MySQL.

## Features & Minimal UI/UX Architecture

- **Authentication**: Email/password registration and sign-in backed by `bcryptjs` password hashing and HTTP-only JWT cookies.
- **Task Management**: Create, edit, complete, filter, and delete tasks with priority (`low`, `medium`, `high`), status (`pending`, `in_progress`, `completed`), category, and due date.
- **Minimal UI/UX Architecture**:
  - **Sidebar**: Smart list views, status/priority filters, and category navigation.
  - **TopBar**: Search, quick-add input, and theme toggle.
  - **TaskRow & TaskDrawer**: Clean scannable task rows with a slide-over drawer for editing task details.
  - **Theme & Feedback**: Light/dark theme support (`ThemeContext`), skeleton loading states (`SkeletonList`), empty states (`EmptyState`), and toast notifications (`ToastContext`).

## Tech Stack

- **Frontend**: React 19, Vite, Lucide Icons, CSS design tokens
- **Backend**: Node.js, Express, `mysql2`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`
- **Database**: MySQL 8 (`doit_db` with `users` and `tasks` tables)

## Project Structure

```text
doIT/
├── client/          # React + Vite frontend
├── server/          # Express API + Node test runner tests
├── schema.sql       # MySQL database and table definitions
├── .env.example     # Environment variable template
└── .gitignore
```

## Local MySQL Setup

1. Ensure your local MySQL server is running.
2. Import `schema.sql` to create the `doit_db` database and tables:

   ```bash
   mysql -u root -p < schema.sql
   ```

3. Verify the `doit_db` tables exist:

   ```sql
   USE doit_db;
   SHOW TABLES;
   ```

   You should see `users` and `tasks`.

## Environment Setup

1. Copy `.env.example` to `.env` in the project root:

   ```bash
   cp .env.example .env
   ```

2. Open `.env` and fill in your local `DB_PASSWORD` and a strong random `JWT_SECRET`:

   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password_here
   DB_NAME=doit_db
   JWT_SECRET=replace_with_a_long_random_secret_string
   CLIENT_URL=http://localhost:5173
   ```

## Running the Application

### Backend (`http://localhost:5000`)

```bash
cd server
npm install
npm run dev      # development with --watch
# or
npm start        # production start
```

### Frontend (`http://localhost:5173`)

The Vite dev server proxies `/api` requests to `http://localhost:5000`.

```bash
cd client
npm install
npm run dev
```

## Tests & Production Build

Run the backend test suite:

```bash
cd server
npm test
```

Create a production frontend build:

```bash
cd client
npm run build
```
