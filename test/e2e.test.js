const request = require('supertest');
const app = require('../app');
const db = require('../db');
const models = require('../models');

// Ensure a clean DB for tests
beforeAll(()=>{
  // clear tables
  try {
    db.prepare('DELETE FROM appointments').run();
    db.prepare('DELETE FROM availability').run();
    db.prepare('DELETE FROM users').run();
  } catch(e) {
    // ignore
  }
});

describe('E2E flow', ()=>{
  let tokens = {};
  let ids = {};
  const slot1 = new Date(Date.now()+60*60*1000).toISOString(); // T1: +1h
  const slot2 = new Date(Date.now()+2*60*60*1000).toISOString(); // T2: +2h

  test('full assignment flow', async ()=>{
    // Student A1 registers
    const r1 = await request(app).post('/auth/register').send({ name:'Student A1', email:'a1@example.com', password:'pass123', role:'student' });
    expect(r1.statusCode).toBe(200);
    tokens.a1 = r1.body.token;
    ids.a1 = r1.body.user.id;

    // Professor P1 registers
    const r2 = await request(app).post('/auth/register').send({ name:'Prof P1', email:'p1@example.com', password:'profpass', role:'professor' });
    expect(r2.statusCode).toBe(200);
    tokens.p1 = r2.body.token;
    ids.p1 = r2.body.user.id;

    // Professor adds availability T1 and T2
    const r3 = await request(app).post('/prof/availability').set('Authorization', 'Bearer '+tokens.p1).send({ slots:[slot1, slot2] });
    expect(r3.statusCode).toBe(200);
    expect(r3.body.added.length).toBeGreaterThanOrEqual(2);

    // Student A1 views slots for P1
    const r4 = await request(app).get('/prof/'+ids.p1+'/slots');
    expect(r4.statusCode).toBe(200);
    const slots = r4.body.slots.map(s=>s.slot_time);
    expect(slots).toContain(slot1);
    expect(slots).toContain(slot2);

    // Student A1 books T1
    const r5 = await request(app).post('/appointments').set('Authorization','Bearer '+tokens.a1).send({ professor_id: ids.p1, slot_time: slot1 });
    expect(r5.statusCode).toBe(200);
    const apptA1 = r5.body.appointment;
    expect(apptA1.slot_time).toBe(slot1);

    // Register Student A2 and book T2
    const r6 = await request(app).post('/auth/register').send({ name:'Student A2', email:'a2@example.com', password:'pass234', role:'student' });
    expect(r6.statusCode).toBe(200);
    tokens.a2 = r6.body.token;
    ids.a2 = r6.body.user.id;

    const r7 = await request(app).post('/appointments').set('Authorization','Bearer '+tokens.a2).send({ professor_id: ids.p1, slot_time: slot2 });
    expect(r7.statusCode).toBe(200);
    const apptA2 = r7.body.appointment;
    expect(apptA2.slot_time).toBe(slot2);

    // Professor cancels appointment for A1
    const r8 = await request(app).delete('/appointments/'+apptA1.id).set('Authorization','Bearer '+tokens.p1);
    expect(r8.statusCode).toBe(200);

    // Student A1 checks appointments -> should be none with status 'booked'
    const r9 = await request(app).get('/appointments').set('Authorization','Bearer '+tokens.a1);
    expect(r9.statusCode).toBe(200);
    const remaining = r9.body.appointments.filter(a=>a.status==='booked');
    expect(remaining.length).toBe(0);
  }, 20000);
});
