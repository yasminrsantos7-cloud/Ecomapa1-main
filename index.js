const express = require('express');
const { app: authApp } = require('./server/auth-server');

const app = express();
app.use(authApp);

module.exports = app;
