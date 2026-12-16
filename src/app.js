require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origine non autorisée par CORS.'));
    }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '../public')));

app.use(require('./routes/publicRoutes'));
app.use(require('./routes/authRoutes'));
app.use(require('./routes/studentRoutes'));
app.use(require('./routes/plainteRoutes'));
app.use(require('./routes/managementRoutes'));

module.exports = app;
