const db = require('./db');
const bcrypt = require('bcrypt');

function init() {
  // users: id, name, email, password_hash, role (student|professor)
  db.prepare(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('student','professor'))
  )`).run();

  // availability: id, professor_id, slot_time (ISO string), created_at
  db.prepare(`CREATE TABLE IF NOT EXISTS availability (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    professor_id INTEGER NOT NULL,
    slot_time TEXT NOT NULL,
    CONSTRAINT fk_prof FOREIGN KEY(professor_id) REFERENCES users(id) ON DELETE CASCADE
  )`).run();

  // appointments: id, student_id, professor_id, slot_time, status (booked|cancelled), created_at
  db.prepare(`CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    professor_id INTEGER NOT NULL,
    slot_time TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('booked','cancelled')) DEFAULT 'booked',
    created_at TEXT DEFAULT (datetime('now')),
    CONSTRAINT fk_student FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_prof2 FOREIGN KEY(professor_id) REFERENCES users(id) ON DELETE CASCADE
  )`).run();
}

function createUser(name, email, password, role) {
  const hash = bcrypt.hashSync(password, 8);
  const stmt = db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
  const info = stmt.run(name,email,hash,role);
  return { id: info.lastInsertRowid, name, email, role };
}

function findUserByEmail(email) {
  return db.prepare('SELECT id,name,email,password_hash,role FROM users WHERE email = ?').get(email);
}

function findUserById(id) {
  return db.prepare('SELECT id,name,email,role FROM users WHERE id = ?').get(id);
}

function addAvailability(professor_id, slot_time) {
  const stmt = db.prepare('INSERT INTO availability (professor_id,slot_time) VALUES (?,?)');
  const info = stmt.run(professor_id, slot_time);
  return { id: info.lastInsertRowid, professor_id, slot_time };
}

function listAvailableSlots(professor_id) {
  // availability slots not already booked (booked appointments with status booked)
  const rows = db.prepare(`SELECT a.id, a.slot_time FROM availability a
    WHERE a.professor_id = ? AND NOT EXISTS (
      SELECT 1 FROM appointments ap WHERE ap.professor_id = a.professor_id AND ap.slot_time = a.slot_time AND ap.status = 'booked'
    ) ORDER BY a.slot_time`).all(professor_id);
  return rows;
}

function bookAppointment(student_id, professor_id, slot_time) {
  // ensure slot exists and not already booked
  const slot = db.prepare('SELECT id FROM availability WHERE professor_id = ? AND slot_time = ?').get(professor_id, slot_time);
  if (!slot) throw new Error('slot_not_found');
  const already = db.prepare('SELECT id FROM appointments WHERE professor_id = ? AND slot_time = ? AND status = \'booked\'').get(professor_id, slot_time);
  if (already) throw new Error('slot_already_booked');
  const stmt = db.prepare('INSERT INTO appointments (student_id,professor_id,slot_time,status) VALUES (?,?,?,\'booked\')');
  const info = stmt.run(student_id,professor_id,slot_time);
  return { id: info.lastInsertRowid, student_id, professor_id, slot_time, status: 'booked' };
}

function cancelAppointmentByProfessor(appointment_id, professor_id) {
  // only professor who owns can cancel
  const ap = db.prepare('SELECT * FROM appointments WHERE id = ? AND professor_id = ?').get(appointment_id, professor_id);
  if (!ap) throw new Error('not_found_or_not_owner');
  db.prepare('UPDATE appointments SET status = \'cancelled\' WHERE id = ?').run(appointment_id);
  return true;
}

function getAppointmentsByStudent(student_id) {
  return db.prepare('SELECT id, professor_id, slot_time, status FROM appointments WHERE student_id = ? ORDER BY created_at DESC').all(student_id);
}

module.exports = {
  init,
  createUser,
  findUserByEmail,
  findUserById,
  addAvailability,
  listAvailableSlots,
  bookAppointment,
  cancelAppointmentByProfessor,
  getAppointmentsByStudent
};
