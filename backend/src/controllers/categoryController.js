const db = require('../db');

exports.list = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.create = async (req, res) => {
  const { name, type, color } = req.body;
  if (!name || !type) return res.status(400).json({ message: 'name and type required' });

  try {
    const { rows } = await db.query(
      'INSERT INTO categories (name, type, color, user_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, type, color || '#6366f1', req.user.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
