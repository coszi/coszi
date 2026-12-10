const fs = require('fs');
const path = require('path');

// Tiny .env loader (no dependencies)
(function loadEnv() {
  const f = path.join(__dirname, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2];
    if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
})();

module.exports = {
  pageToken: process.env.PAGE_ACCESS_TOKEN || '',
  verifyToken: process.env.VERIFY_TOKEN || '',
  appSecret: process.env.APP_SECRET || '',
  admins: (process.env.ADMIN_IDS || '').split(',').map((s) => s.trim()).filter(Boolean),
  prefix: process.env.PREFIX || '!',
  port: Number(process.env.PORT) || 3000,
  botName: process.env.BOT_NAME || 'Velocity',
  graph: process.env.GRAPH_VERSION || 'v21.0',
  gemini: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  dataFile: process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json'),
  dryRun: process.env.DRY_RUN === '1',
};
