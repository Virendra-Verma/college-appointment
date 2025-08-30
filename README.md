# College Appointment System - Backend (Node.js + Express + SQLite)

## Overview
This repository contains a minimal backend API to support a college appointment booking flow. It includes one E2E automated test (Jest + Supertest) which performs the required user flow in the assignment.

## Requirements
- Node.js 18+ recommended
- npm

## Setup
1. Extract the ZIP.
2. Copy `.env.example` to `.env` and (optionally) change `JWT_SECRET`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run migrations (the app will create DB tables on first start).

## Run API (dev)
```bash
npm start
# or for development:
npm run dev
```

## Run tests (E2E)
```bash
npm test
```

The included Jest E2E test covers the flow:
- Student A1 registers & logs in
- Professor P1 registers & logs in
- Professor P1 adds availability slots (T1, T2)
- Student A1 views slots and books T1
- Student A2 registers, logs in and books T2
- Professor P1 cancels appointment for A1
- Student A1 checks appointments and has none pending

## Files
- `app.js` - Express app entrypoint
- `db.js` - SQLite database connection & helper
- `models.js` - Table creation and helper queries
- `routes/*.js` - Route handlers
- `test/e2e.test.js` - Jest E2E test

