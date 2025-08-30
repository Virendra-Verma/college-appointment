require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const authRoutes = require('./routes/auth');
const profRoutes = require('./routes/professor');
const apptRoutes = require('./routes/appointments');
const { init } = require('./models');

const app = express();
app.use(bodyParser.json());

// initialize DB (create tables)
init();

app.use('/auth', authRoutes);
app.use('/prof', profRoutes);
app.use('/appointments', apptRoutes);

// health
app.get('/', (req,res)=>res.json({ok:true}));

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, ()=>{
    console.log('Server started on', PORT);
  });
}

module.exports = app;
