const app = require('./src/app');
const { PORT } = require('./src/config/env');

app.listen(PORT, () => {
  console.log(`\n  Asopalav API running at http://localhost:${PORT}/api`);
  console.log(`  Health check: http://localhost:${PORT}/api/health\n`);
});
