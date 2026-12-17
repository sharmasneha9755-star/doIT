import { Router } from 'express';
import pool from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import {
  VALID_PRIORITIES,
  VALID_STATUSES,
  sanitizeString,
  validateTaskId,
  validateCreateTask,
  validateUpdateTask,
} from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

/**
 * Verifies task existence and ownership. Returns an error descriptor or null if authorized.
 * @param {number} taskId
 * @param {number} userId
 * @returns {Promise<{ status: number, error: string } | null>}
 */
async function verifyTaskOwnership(taskId, userId) {
  const [rows] = await pool.execute('SELECT id, user_id FROM tasks WHERE id = ?', [taskId]);
  if (rows.length === 0) {
    return { status: 404, error: 'Task not found' };
  }
  if (rows[0].user_id !== userId) {
    return { status: 403, error: 'You do not have permission to access this task' };
  }
  return null;
}

/**
 * GET /api/tasks
 * Lists tasks belonging to the authenticated user with optional query filters.
 */
router.get('/', async (req, res, next) => {
  try {
    const conditions = ['user_id = ?'];
    const params = [req.user.id];

    if (req.query.status !== undefined && req.query.status !== '') {
      const status = sanitizeString(String(req.query.status));
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: `Invalid status filter. Allowed: ${VALID_STATUSES.join(', ')}` });
      }
      conditions.push('status = ?');
      params.push(status);
    }

    if (req.query.priority !== undefined && req.query.priority !== '') {
      const priority = sanitizeString(String(req.query.priority));
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: `Invalid priority filter. Allowed: ${VALID_PRIORITIES.join(', ')}` });
      }
      conditions.push('priority = ?');
      params.push(priority);
    }

    if (req.query.category !== undefined && req.query.category !== '') {
      const category = sanitizeString(String(req.query.category));
      if (category) {
        conditions.push('category = ?');
        params.push(category);
      }
    }

    if (req.query.search !== undefined && req.query.search !== '') {
      const search = sanitizeString(String(req.query.search));
      if (search) {
        const pattern = `%${search}%`;
        conditions.push('(title LIKE ? OR description LIKE ?)');
        params.push(pattern, pattern);
      }
    }

    const sql = `
      SELECT id, user_id, title, description, priority, status, category, due_date, created_at, updated_at
      FROM tasks
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
    `;

    const [tasks] = await pool.execute(sql, params);
    return res.status(200).json({ tasks });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/tasks
 * Creates a new task owned by the authenticated user.
 */
router.post('/', validateCreateTask, async (req, res, next) => {
  try {
    const { title, description, priority, status, category, due_date } = req.validatedTask;

    const [result] = await pool.execute(
      `INSERT INTO tasks (user_id, title, description, priority, status, category, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description, priority, status, category, due_date]
    );

    const [rows] = await pool.execute(
      `SELECT id, user_id, title, description, priority, status, category, due_date, created_at, updated_at
       FROM tasks
       WHERE id = ? AND user_id = ?`,
      [result.insertId, req.user.id]
    );

    return res.status(201).json({ task: rows[0] });
  } catch (err) {
    return next(err);
  }
});

/**
 * Shared handler for PATCH and PUT /api/tasks/:id.
 */
async function updateTaskHandler(req, res, next) {
  try {
    const denial = await verifyTaskOwnership(req.taskId, req.user.id);
    if (denial) {
      return res.status(denial.status).json({ error: denial.error });
    }

    const updates = req.validatedTaskUpdates;
    const allowedColumns = ['title', 'description', 'priority', 'status', 'category', 'due_date'];
    const setClauses = [];
    const params = [];

    for (const column of allowedColumns) {
      if (Object.prototype.hasOwnProperty.call(updates, column)) {
        setClauses.push(`${column} = ?`);
        params.push(updates[column]);
      }
    }

    params.push(req.taskId, req.user.id);

    await pool.execute(
      `UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ? AND user_id = ?`,
      params
    );

    const [rows] = await pool.execute(
      `SELECT id, user_id, title, description, priority, status, category, due_date, created_at, updated_at
       FROM tasks
       WHERE id = ? AND user_id = ?`,
      [req.taskId, req.user.id]
    );

    return res.status(200).json({ task: rows[0] });
  } catch (err) {
    return next(err);
  }
}

router.patch('/:id', validateTaskId, validateUpdateTask, updateTaskHandler);
router.put('/:id', validateTaskId, validateUpdateTask, updateTaskHandler);

/**
 * DELETE /api/tasks/:id
 * Deletes a task owned by the authenticated user.
 */
router.delete('/:id', validateTaskId, async (req, res, next) => {
  try {
    const denial = await verifyTaskOwnership(req.taskId, req.user.id);
    if (denial) {
      return res.status(denial.status).json({ error: denial.error });
    }

    await pool.execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', [
      req.taskId,
      req.user.id,
    ]);

    return res.status(200).json({ message: 'Task deleted', id: req.taskId });
  } catch (err) {
    return next(err);
  }
});

export default router;
