import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'doit-test-jwt-secret-key-32-chars';
process.env.NODE_ENV = 'test';

const { default: pool } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');

/**
 * Creates an in-memory mock implementation of `pool.execute` supporting
 * the parameterized queries used by auth and tasks routes.
 */
function createInMemoryDbMock() {
  const users = [];
  const tasks = [];
  let nextUserId = 1;
  let nextTaskId = 1;

  return async function mockExecute(sql, params = []) {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    // --- USERS ---
    if (normalized === 'SELECT id FROM users WHERE email = ?') {
      const [email] = params;
      const rows = users.filter((u) => u.email === email).map((u) => ({ id: u.id }));
      return [rows, []];
    }

    if (normalized === 'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)') {
      const [name, email, password_hash] = params;
      const id = nextUserId++;
      users.push({
        id,
        name,
        email,
        password_hash,
        created_at: new Date().toISOString(),
      });
      return [{ insertId: id, affectedRows: 1 }, []];
    }

    if (normalized === 'SELECT id, name, email, created_at FROM users WHERE id = ?') {
      const [id] = params;
      const rows = users
        .filter((u) => u.id === id)
        .map(({ id: uid, name, email, created_at }) => ({ id: uid, name, email, created_at }));
      return [rows, []];
    }

    if (normalized === 'SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?') {
      const [email] = params;
      const rows = users
        .filter((u) => u.email === email)
        .map((u) => ({ ...u }));
      return [rows, []];
    }

    // --- TASKS ---
    if (normalized === 'SELECT id, user_id FROM tasks WHERE id = ?') {
      const [id] = params;
      const rows = tasks
        .filter((t) => t.id === id)
        .map((t) => ({ id: t.id, user_id: t.user_id }));
      return [rows, []];
    }

    if (
      normalized.startsWith(
        'INSERT INTO tasks (user_id, title, description, priority, status, category, due_date)'
      )
    ) {
      const [user_id, title, description, priority, status, category, due_date] = params;
      const id = nextTaskId++;
      const now = new Date().toISOString();
      tasks.push({
        id,
        user_id,
        title,
        description,
        priority,
        status,
        category,
        due_date,
        created_at: now,
        updated_at: now,
      });
      return [{ insertId: id, affectedRows: 1 }, []];
    }

    if (
      normalized ===
      'SELECT id, user_id, title, description, priority, status, category, due_date, created_at, updated_at FROM tasks WHERE id = ? AND user_id = ?'
    ) {
      const [id, user_id] = params;
      const rows = tasks.filter((t) => t.id === id && t.user_id === user_id).map((t) => ({ ...t }));
      return [rows, []];
    }

    if (
      normalized.startsWith(
        'SELECT id, user_id, title, description, priority, status, category, due_date, created_at, updated_at FROM tasks WHERE '
      )
    ) {
      const wherePart = normalized.split(' WHERE ')[1].split(' ORDER BY ')[0];
      const clauses = wherePart.split(' AND ');
      let paramIdx = 0;
      let filtered = [...tasks];

      for (const clause of clauses) {
        if (clause === 'user_id = ?') {
          const val = params[paramIdx++];
          filtered = filtered.filter((t) => t.user_id === val);
        } else if (clause === 'status = ?') {
          const val = params[paramIdx++];
          filtered = filtered.filter((t) => t.status === val);
        } else if (clause === 'priority = ?') {
          const val = params[paramIdx++];
          filtered = filtered.filter((t) => t.priority === val);
        } else if (clause === 'category = ?') {
          const val = params[paramIdx++];
          filtered = filtered.filter((t) => t.category === val);
        } else if (clause === '(title LIKE ? OR description LIKE ?)') {
          const p1 = params[paramIdx++];
          const p2 = params[paramIdx++];
          const term = p1.slice(1, -1).toLowerCase();
          assert.equal(p1, p2);
          filtered = filtered.filter(
            (t) =>
              (t.title && t.title.toLowerCase().includes(term)) ||
              (t.description && t.description.toLowerCase().includes(term))
          );
        } else {
          throw new Error(`Unhandled WHERE clause in mock: ${clause}`);
        }
      }

      filtered.sort((a, b) => b.id - a.id);
      return [filtered.map((t) => ({ ...t })), []];
    }

    if (normalized.startsWith('UPDATE tasks SET ')) {
      const setPart = normalized.slice('UPDATE tasks SET '.length).split(' WHERE ')[0];
      const assignments = setPart.split(', ').map((a) => a.replace(' = ?', ''));
      const taskId = params[assignments.length];
      const userId = params[assignments.length + 1];
      const target = tasks.find((t) => t.id === taskId && t.user_id === userId);
      if (!target) {
        return [{ affectedRows: 0 }, []];
      }
      assignments.forEach((col, idx) => {
        target[col] = params[idx];
      });
      target.updated_at = new Date().toISOString();
      return [{ affectedRows: 1 }, []];
    }

    if (normalized === 'DELETE FROM tasks WHERE id = ? AND user_id = ?') {
      const [id, userId] = params;
      const idx = tasks.findIndex((t) => t.id === id && t.user_id === userId);
      if (idx === -1) {
        return [{ affectedRows: 0 }, []];
      }
      tasks.splice(idx, 1);
      return [{ affectedRows: 1 }, []];
    }

    throw new Error(`Unexpected SQL query in mock: ${normalized}`);
  };
}

/**
 * Extracts `token=...` cookie pair from a Response's Set-Cookie header.
 */
function extractTokenCookie(res) {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/token=([^;]+)/);
  return match ? `token=${match[1]}` : '';
}

describe('doIT API Black-Box Tests', () => {
  let server;
  let baseUrl;
  let originalExecute;

  let userACookie = '';
  let userBCookie = '';
  let createdTaskId = null;

  before(async () => {
    originalExecute = pool.execute;
    pool.execute = createInMemoryDbMock();

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    pool.execute = originalExecute;
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns 200 { status: "ok" }', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.ok(body.timestamp);
  });

  describe('Auth endpoints', () => {
    it('POST /api/auth/register rejects invalid email with 400', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'not-an-email',
          password: 'password123',
          confirmPassword: 'password123',
        }),
      });
      assert.equal(res.status, 400);
    });

    it('POST /api/auth/register rejects short password (< 6 chars) with 400', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice@example.com',
          password: '12345',
          confirmPassword: '12345',
        }),
      });
      assert.equal(res.status, 400);
    });

    it('POST /api/auth/register rejects mismatched confirmPassword with 400', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'password123',
          confirmPassword: 'differentPassword',
        }),
      });
      assert.equal(res.status, 400);
    });

    it('POST /api/auth/register creates user (201), omits password_hash, and sets HttpOnly cookie', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'password123',
          confirmPassword: 'password123',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.user.email, 'alice@example.com');
      assert.equal(body.user.name, 'Alice');
      assert.equal(body.user.password_hash, undefined);

      const setCookie = res.headers.get('set-cookie') || '';
      assert.match(setCookie, /token=/);
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Lax/i);

      userACookie = extractTokenCookie(res);
      assert.ok(userACookie);
    });

    it('POST /api/auth/register rejects duplicate email with 409', async () => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice Two',
          email: 'alice@example.com',
          password: 'password123',
          confirmPassword: 'password123',
        }),
      });
      assert.equal(res.status, 409);
    });

    it('POST /api/auth/login rejects wrong password with 401', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'alice@example.com',
          password: 'wrong-password',
        }),
      });
      assert.equal(res.status, 401);
    });

    it('POST /api/auth/login succeeds with valid credentials (200), omits password_hash, and sets cookie', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'alice@example.com',
          password: 'password123',
        }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.user.email, 'alice@example.com');
      assert.equal(body.user.password_hash, undefined);

      userACookie = extractTokenCookie(res);
      assert.ok(userACookie);
    });

    it('GET /api/auth/me returns 401 when unauthenticated', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`);
      assert.equal(res.status, 401);
    });

    it('GET /api/auth/me returns 200 { user } when authenticated', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.user.email, 'alice@example.com');
      assert.equal(body.user.password_hash, undefined);
    });
  });

  describe('Tasks CRUD & Isolation', () => {
    it('GET /api/tasks returns 401 when unauthenticated', async () => {
      const res = await fetch(`${baseUrl}/api/tasks`);
      assert.equal(res.status, 401);
    });

    it('POST /api/tasks rejects empty title with 400', async () => {
      const res = await fetch(`${baseUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({ title: '   ' }),
      });
      assert.equal(res.status, 400);
    });

    it('POST /api/tasks rejects invalid priority with 400', async () => {
      const res = await fetch(`${baseUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({ title: 'Valid title', priority: 'urgent' }),
      });
      assert.equal(res.status, 400);
    });

    it('POST /api/tasks creates valid task (201) and sanitizes XSS payloads in title/description', async () => {
      const res = await fetch(`${baseUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: '<script>alert(1)</script>Buy milk',
          description: '<img src=x onerror=alert(1)>2% organic',
          priority: 'high',
          status: 'pending',
          category: 'Shopping',
          due_date: '2026-12-31',
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.ok(body.task.id);
      assert.equal(body.task.title, 'scriptalert(1)/scriptBuy milk');
      assert.equal(body.task.description, 'img src=x onerror=alert(1)2% organic');
      assert.ok(!body.task.title.includes('<') && !body.task.title.includes('>'));
      assert.ok(!body.task.description.includes('<') && !body.task.description.includes('>'));
      createdTaskId = body.task.id;
    });

    it('GET /api/tasks supports filtering by status, priority, category, and search', async () => {
      // Create a second task for User A
      const createRes = await fetch(`${baseUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({
          title: 'Write audit report',
          description: 'Security checks',
          priority: 'low',
          status: 'completed',
          category: 'Work',
        }),
      });
      assert.equal(createRes.status, 201);

      const statusRes = await fetch(`${baseUrl}/api/tasks?status=completed`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(statusRes.status, 200);
      const statusBody = await statusRes.json();
      assert.equal(statusBody.tasks.length, 1);
      assert.equal(statusBody.tasks[0].title, 'Write audit report');

      const priorityRes = await fetch(`${baseUrl}/api/tasks?priority=high`, {
        headers: { Cookie: userACookie },
      });
      const priorityBody = await priorityRes.json();
      assert.equal(priorityBody.tasks.length, 1);
      assert.equal(priorityBody.tasks[0].id, createdTaskId);

      const categoryRes = await fetch(`${baseUrl}/api/tasks?category=Work`, {
        headers: { Cookie: userACookie },
      });
      const categoryBody = await categoryRes.json();
      assert.equal(categoryBody.tasks.length, 1);
      assert.equal(categoryBody.tasks[0].category, 'Work');

      const searchRes = await fetch(`${baseUrl}/api/tasks?search=milk`, {
        headers: { Cookie: userACookie },
      });
      const searchBody = await searchRes.json();
      assert.equal(searchBody.tasks.length, 1);
      assert.equal(searchBody.tasks[0].id, createdTaskId);
    });

    it('PATCH /api/tasks/:id updates task fields', async () => {
      const res = await fetch(`${baseUrl}/api/tasks/${createdTaskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({
          status: 'in_progress',
          title: 'Buy oat milk',
        }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.task.status, 'in_progress');
      assert.equal(body.task.title, 'Buy oat milk');
    });

    it('Cross-user isolation: User B cannot PATCH or DELETE User A task (403)', async () => {
      const regB = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Bob',
          email: 'bob@example.com',
          password: 'password123',
          confirmPassword: 'password123',
        }),
      });
      assert.equal(regB.status, 201);
      userBCookie = extractTokenCookie(regB);

      const patchRes = await fetch(`${baseUrl}/api/tasks/${createdTaskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userBCookie,
        },
        body: JSON.stringify({ status: 'completed' }),
      });
      assert.equal(patchRes.status, 403);

      const delRes = await fetch(`${baseUrl}/api/tasks/${createdTaskId}`, {
        method: 'DELETE',
        headers: { Cookie: userBCookie },
      });
      assert.equal(delRes.status, 403);
    });

    it('DELETE /api/tasks/:id removes task and subsequent GET excludes it', async () => {
      const delRes = await fetch(`${baseUrl}/api/tasks/${createdTaskId}`, {
        method: 'DELETE',
        headers: { Cookie: userACookie },
      });
      assert.equal(delRes.status, 200);

      const listRes = await fetch(`${baseUrl}/api/tasks`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(listRes.status, 200);
      const listBody = await listRes.json();
      assert.equal(
        listBody.tasks.some((t) => t.id === createdTaskId),
        false
      );
    });
  });

  describe('Logout', () => {
    it('POST /api/auth/logout returns 200 and clears token cookie', async () => {
      const res = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: userACookie },
      });
      assert.equal(res.status, 200);
      const setCookie = res.headers.get('set-cookie') || '';
      assert.match(setCookie, /token=;/);
    });
  });
});
