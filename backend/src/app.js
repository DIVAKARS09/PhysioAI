const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/v1/auth.routes');
const clinicRoutes = require('./routes/v1/clinic.routes');
const rehabRoutes = require('./routes/v1/rehab.routes');
const platformRoutes = require('./routes/v1/platform.routes');
const clinicalRoutes = require('./routes/v1/clinical.routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true, service: 'physioai-api', version: '2.0.0', ts: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', clinicRoutes);
app.use('/api/v1', rehabRoutes);
app.use('/api/v1', platformRoutes);
app.use('/api/v1', clinicalRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
