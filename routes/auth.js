const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const models = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

router.post('/register', (req,res)=>{
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'missing_fields' });
  if (!['student','professor'].includes(role)) return res.status(400).json({ error: 'invalid_role' });
  const existing = models.findUserByEmail(email);
  if (existing) return res.status(409).json({ error: 'email_taken' });
  const user = models.createUser(name,email,password,role);
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.post('/login', (req,res)=>{
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
  const u = models.findUserByEmail(email);
  if (!u) return res.status(401).json({ error: 'invalid_credentials' });
  const ok = bcrypt.compareSync(password, u.password_hash);
  if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
  const token = jwt.sign({ id: u.id, role: u.role }, JWT_SECRET);
  res.json({ token, user: { id: u.id, name: u.name, email: u.email, role: u.role } });
});

module.exports = router;
