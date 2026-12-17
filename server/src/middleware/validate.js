export const VALID_PRIORITIES = ['low', 'medium', 'high'];
export const VALID_STATUSES = ['pending', 'in_progress', 'completed'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Trims whitespace and strips `<` and `>` characters to prevent XSS payloads.
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeString(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/[<>]/g, '');
}

/**
 * Checks whether a string is a valid email address.
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 255 && EMAIL_REGEX.test(email);
}

/**
 * Checks whether a string is a valid calendar date in YYYY-MM-DD format.
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isValidDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates and sanitizes registration payloads.
 */
export function validateRegister(req, res, next) {
  const name = sanitizeString(req.body?.name);
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const email = sanitizeString(rawEmail);
  const password = req.body?.password;
  const confirmPassword = req.body?.confirmPassword ?? req.body?.passwordConfirm;

  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Name is required and must be at most 100 characters' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  req.body = { ...req.body, name, email, password };
  return next();
}

/**
 * Validates and sanitizes login payloads.
 */
export function validateLogin(req, res, next) {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const email = sanitizeString(rawEmail);
  const password = req.body?.password;

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }
  if (typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({ error: 'Password is required' });
  }

  req.body = { ...req.body, email, password };
  return next();
}

/**
 * Validates `:id` route parameter as a positive integer.
 */
export function validateTaskId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }
  req.taskId = id;
  return next();
}

/**
 * Validates and sanitizes task creation payloads.
 */
export function validateCreateTask(req, res, next) {
  const title = sanitizeString(req.body?.title);
  if (!title || title.length > 255) {
    return res.status(400).json({ error: 'Title is required and must be at most 255 characters' });
  }

  const description =
    req.body?.description !== undefined && req.body?.description !== null
      ? sanitizeString(String(req.body.description))
      : null;

  const priority = req.body?.priority !== undefined ? sanitizeString(req.body.priority) : 'medium';
  if (!VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `Priority must be one of: ${VALID_PRIORITIES.join(', ')}` });
  }

  const status = req.body?.status !== undefined ? sanitizeString(req.body.status) : 'pending';
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  const rawCategory = req.body?.category !== undefined ? sanitizeString(req.body.category) : 'General';
  const category = rawCategory || 'General';
  if (category.length > 64) {
    return res.status(400).json({ error: 'Category must be at most 64 characters' });
  }

  let due_date = null;
  if (req.body?.due_date !== undefined && req.body?.due_date !== null && req.body?.due_date !== '') {
    const candidate = sanitizeString(String(req.body.due_date));
    if (!isValidDate(candidate)) {
      return res.status(400).json({ error: 'due_date must be a valid date in YYYY-MM-DD format' });
    }
    due_date = candidate;
  }

  req.validatedTask = { title, description, priority, status, category, due_date };
  return next();
}

/**
 * Validates and sanitizes partial or full task update payloads.
 */
export function validateUpdateTask(req, res, next) {
  const updates = {};

  if (req.body?.title !== undefined) {
    const title = sanitizeString(req.body.title);
    if (!title || title.length > 255) {
      return res.status(400).json({ error: 'Title must be a non-empty string up to 255 characters' });
    }
    updates.title = title;
  }

  if (req.body?.description !== undefined) {
    updates.description =
      req.body.description === null ? null : sanitizeString(String(req.body.description));
  }

  if (req.body?.priority !== undefined) {
    const priority = sanitizeString(req.body.priority);
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: `Priority must be one of: ${VALID_PRIORITIES.join(', ')}` });
    }
    updates.priority = priority;
  }

  if (req.body?.status !== undefined) {
    const status = sanitizeString(req.body.status);
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
    }
    updates.status = status;
  }

  if (req.body?.category !== undefined) {
    const category = sanitizeString(req.body.category) || 'General';
    if (category.length > 64) {
      return res.status(400).json({ error: 'Category must be at most 64 characters' });
    }
    updates.category = category;
  }

  if (req.body?.due_date !== undefined) {
    if (req.body.due_date === null || req.body.due_date === '') {
      updates.due_date = null;
    } else {
      const candidate = sanitizeString(String(req.body.due_date));
      if (!isValidDate(candidate)) {
        return res.status(400).json({ error: 'due_date must be a valid date in YYYY-MM-DD format' });
      }
      updates.due_date = candidate;
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'At least one valid task field must be provided for update' });
  }

  req.validatedTaskUpdates = updates;
  return next();
}
