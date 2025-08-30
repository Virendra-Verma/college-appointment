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

// book appointment (student)
router.post('/', authMiddleware, (req,res)=>{
  if (!req.user || req.user.role !== 'student') return res.status(403).json({ error: 'forbidden' });
  const { professor_id, slot_time } = req.body;
  if (!professor_id || !slot_time) return res.status(400).json({ error: 'missing_fields' });
  try {
    const ap = models.bookAppointment(req.user.id, professor_id, slot_time);
    res.json({ appointment: ap });
  } catch(e) {
    if (e.message === 'slot_not_found') return res.status(404).json({ error: 'slot_not_found' });
    if (e.message === 'slot_already_booked') return res.status(409).json({ error: 'slot_already_booked' });
    res.status(500).json({ error: 'server_error', details: e.message });
  }
});

// professor cancels appointment
router.delete('/:appointmentId', authMiddleware, (req,res)=>{
  if (!req.user || req.user.role !== 'professor') return res.status(403).json({ error: 'forbidden' });
  const apid = req.params.appointmentId;
  try {
    models.cancelAppointmentByProfessor(apid, req.user.id);
    res.json({ ok:true });
  } catch(e){
    return res.status(404).json({ error: e.message });
  }
});

// student views their appointments
router.get('/', authMiddleware, (req,res)=>{
  if (!req.user || req.user.role !== 'student') return res.status(403).json({ error: 'forbidden' });
  const rows = models.getAppointmentsByStudent(req.user.id);
  res.json({ appointments: rows });
});

module.exports = router;
