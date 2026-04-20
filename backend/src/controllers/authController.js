const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const DEFAULT_CATEGORIES = [
  { name: 'Salary',          type: 'income',  color: '#22c55e' },
  { name: 'Freelance',       type: 'income',  color: '#10b981' },
  { name: 'Investment',      type: 'income',  color: '#06b6d4' },
  { name: 'Food & Dining',   type: 'expense', color: '#f59e0b' },
  { name: 'Housing',         type: 'expense', color: '#ef4444' },
  { name: 'Transportation',  type: 'expense', color: '#8b5cf6' },
  { name: 'Healthcare',      type: 'expense', color: '#ec4899' },
  { name: 'Entertainment',   type: 'expense', color: '#f97316' },
  { name: 'Shopping',        type: 'expense', color: '#3b82f6' },
  { name: 'Utilities',       type: 'expense', color: '#6366f1' },
];

exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: 'All fields required' });

  try {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length)
      return res.status(409).json({ message: 'Email already in use' });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, hash]
    );
    const user = rows[0];

    for (const cat of DEFAULT_CATEGORIES) {
      await db.query(
        'INSERT INTO categories (name, type, color, user_id, is_default) VALUES ($1, $2, $3, $4, TRUE)',
        [cat.name, cat.type, cat.color, user.id]
      );
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'All fields required' });

  try {
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.me = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
