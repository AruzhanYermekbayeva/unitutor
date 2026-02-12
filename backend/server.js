const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
require('dotenv').config();

const app = express();

app.use(cors({ origin: 'http://localhost:5173' })); 
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', require('./routes/auth'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/schedule', require('./routes/schedule'));
app.use('/api/reviews', require('./routes/reviews'));

const start = async () => {
  await connectDB();
  app.listen(process.env.PORT, () => console.log(`Server on port ${process.env.PORT}`));
};
app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err.stack);
  res.status(500).json({
    message: 'Internal Server Error',
    error: err.message || 'Unknown error',  
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});
start();