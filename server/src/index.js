import app from './app.js';

for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[name]) console.warn(`⚠ ${name} is not set. Copy .env.example to .env and fill it in.`);
}

// On Vercel the exported app is used directly; locally we start a server.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`DocuGen API running at http://localhost:${port}`));
}

export default app;
