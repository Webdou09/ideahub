const router = require('express').Router();
const pool = require('../db');
const { requireLogin } = require('../middleware/auth');


router.get('/me', requireLogin, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, username, full_name, bio, avatar_url, role FROM users WHERE id = $1',
      [req.session.userId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.put('/me', requireLogin, async (req, res) => {
  const { username, full_name = '', bio = '', avatar_url = '' } = req.body || {};
  if (![username, full_name, bio, avatar_url].every((v) => typeof v === 'string')
      || !username.trim() || username.trim().length > 30 || full_name.length > 100
      || (avatar_url && !/^https?:\/\//i.test(avatar_url))) {
    return res.status(400).json({ error: 'invalid input' });
  }
  try {

    await pool.query(
      'UPDATE users SET username=$1, full_name=$2, bio=$3, avatar_url=$4 WHERE id=$5',
      [username.trim(), full_name, bio, avatar_url, req.session.userId]);
    res.json({ message: 'saved' });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'user name already used' });
    console.error(err.message);
    res.status(500).json({ error: 'something went wrong' });
  }
});
module.exports = router;