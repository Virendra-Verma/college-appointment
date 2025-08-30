const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const models = require('../models');
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function authMiddleware(req,res,next){
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({ error: 'no_auth' });
  const parts = h.split(' ');
  if (parts.length !== 2) return res.status(401).json({ error: 'bad_auth' });
  try {
    const payload = jwt.verify(parts[1], JWT_SECRET);
    req.user = payload;
    next();
  } catch(e){ return res.status(401).json({ error: 'invalid_token' }); }
}

// professor adds availability slots (array of ISO strings or single string)
router.post('/availability', authMiddleware, (req,res)=>{
  if (!req.user || req.user.role !== 'professor') return res.status(403).json({ error: 'forbidden' });
  const { slots } = req.body;
  if (!slots) return res.status(400).json({ error: 'missing_slots' });
  const arr = Array.isArray(slots) ? slots : [slots];
  const added = [];
  for (const s of arr) {
    const row = models.addAvailability(req.user.id, s);
    added.push(row);
  }
  res.json({ added });
});

// view available slots for a professor
router.get('/:professorId/slots', (req,res)=>{
  const pid = req.params.professorId;
  const rows = models.listAvailableSlots(pid);
  res.json({ slots: rows });
});

module.exports = router;
