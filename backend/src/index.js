import express from 'express';
import cors from 'cors';
import { getDb } from './db.js';
import { loadConfig } from './config.js';
import apiRouter from './routes/index.js';

const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(express.json());

// Eagerly initialise so a bad config fails fast and loudly on startup.
try {
  const { errors } = loadConfig();
  getDb();
  if (errors.length) {
    console.warn('⚠️  config.yaml has validation errors:');
    for (const e of errors) console.warn('   - ' + e);
    console.warn('   The dashboard will keep running so you can fix them.');
  }
  console.log('✅ Database ready and brokers seeded.');
} catch (err) {
  console.error('❌ Startup failed:', err.message);
  process.exit(1);
}

app.use('/api', apiRouter);

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`🚀 Backend listening on http://localhost:${PORT}`);
});
