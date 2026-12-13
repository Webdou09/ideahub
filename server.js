require('dotenv').config();
const express = require('express');
const path = require('path');
const pool = require('./db');
const session = require('express-session');
const { requireAdmin } = require('./middleware/auth');
const app = express();

app.use(express.json());


app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 },
}));

const rateLimit = require('express-rate-limit');

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: 'too many attempts, try again later' },
}));
app.get('/admin.html', requireAdmin, (req, res, next) => next());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/ideas', require('./routes/ideas'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/comments', require('./routes/comments'));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', database: 'not connected' });
  }
});


app.use((err, req, res, next) => {
  console.error(err.message);
  const status = err.status || 500;
  res.status(status).json({
    error: status < 500 ? 'invalid request' : 'something went wrong',
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('server is working'));