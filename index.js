// Vercel detects this root entrypoint as the Express backend.
require('express');
const { app } = require('./server/auth-server');

module.exports = app;
