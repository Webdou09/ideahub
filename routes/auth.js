const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');

const router = express.Router();



router.post('/register', async (req, res) => {
  const { username, email, password, full_name } = req.body || {};


  if (![username, email, password].every((v) => typeof v === 'string' && v.trim())
      || username.trim().length > 30 || password.length < 8
      || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'invalid input' });
  }

  const name = username.trim();
  const mail = email.trim().toLowerCase();
  
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (mail.length > 255 || !emailPattern.test(mail)) {
  return res.status(400).json({ error: 'invalid email' });
}


if (full_name && (typeof full_name !== 'string' || full_name.length > 100)) {
  return res.status(400).json({ error: 'full name is too long' });
}

  try {

    const found = await pool.query(
      'SELECT username, email FROM users WHERE username = $1 OR email = $2',
      [name, mail]
    );
    if (found.rows.length) {
      const errors = {};
      if (found.rows.some((u) => u.username === name)) errors.username = 'user name already used';
      if (found.rows.some((u) => u.email === mail)) errors.email = 'email already used';
      return res.status(409).json({ errors });
    }

    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      `INSERT INTO users (username, email, password_hash, full_name)
       VALUES ($1, $2, $3, $4)`,
      [name, mail, hash, full_name || null]
    );
    res.status(201).json({ message: 'account created' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'invalid input' });
  }

  try {
    const result = await pool.query(
      'SELECT id, password_hash, role FROM users WHERE username = $1',
      [username.trim()]
    );
    const user = result.rows[0];

    const valid = user && await bcrypt.compare(password, user.password_hash);

    if (!valid) return res.status(401).json({ error: 'wrong user name or password' });


    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'something went wrong' });
      req.session.userId = user.id;
      req.session.role = user.role;
      res.json({ message: 'logged in' });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});


router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'something went wrong' });
    res.clearCookie('connect.sid').json({ message: 'logged out' });
  });
});

module.exports = router;