const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const DOCS = path.join(__dirname, 'docs');
const CONFIG_FILE = path.join(__dirname, 'config.json');

// Sanitize file names to prevent path traversal
function safeName(name) {
  const clean = path.basename(name).replace(/[^a-zA-Z0-9_\-\.]/g, '_');
  if (!clean || clean.startsWith('.')) throw new Error('Invalid name');
  return clean;
}

function loadConfig() {
  if (fs.existsSync(CONFIG_FILE)) return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  return {};
}
function saveConfig(cfg) { fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2)); }

// Copy .md + assets to output path
function syncToOutput(name, mdContent) {
  const cfg = loadConfig();
  if (!cfg.outputPath) return;
  fs.mkdirSync(cfg.outputPath, { recursive: true });

  const rewritten = mdContent.replace(
    /!\[([^\]]*)\]\(\/docs\/([^)]+)\)/g,
    '![$1](./$2)'
  );

  const outAssets = path.join(cfg.outputPath, name + '.assets');
  const final = rewritten.replace(
    /<!-- @kiro-assets: .* -->/,
    `<!-- @kiro-assets: ${outAssets} -->`
  );

  fs.writeFileSync(path.join(cfg.outputPath, name + '.md'), final);

  const srcAssets = path.join(DOCS, name + '.assets');
  if (fs.existsSync(srcAssets)) {
    fs.mkdirSync(outAssets, { recursive: true });
    for (const f of fs.readdirSync(srcAssets)) {
      fs.copyFileSync(path.join(srcAssets, f), path.join(outAssets, f));
    }
  }
}

fs.mkdirSync(DOCS, { recursive: true });
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));
app.use('/docs', express.static(DOCS));

// Config
app.get('/api/config', (_, res) => res.json(loadConfig()));
app.post('/api/config', (req, res) => { saveConfig(req.body); res.json({ ok: true }); });

// List files
app.get('/api/files', (_, res) => {
  const files = fs.readdirSync(DOCS).filter(f => f.endsWith('.md')).map(f => f.replace('.md', ''));
  res.json(files);
});

// Load file
app.get('/api/files/:name', (req, res) => {
  const name = safeName(req.params.name);
  const fp = path.join(DOCS, name + '.md');
  if (!fs.existsSync(fp)) return res.status(404).json({ error: 'not found' });
  let content = fs.readFileSync(fp, 'utf8');
  content = content.replace(/<!-- @kiro-start -->[\s\S]*?<!-- @kiro-end -->\n*/g, '');
  res.json({ content });
});

// Save file
app.post('/api/files/:name', (req, res) => {
  const name = safeName(req.params.name);
  let content = req.body.content || '';
  content = content.replace(/<!-- @kiro-start -->[\s\S]*?<!-- @kiro-end -->\n*/g, '');

  const assetsDir = path.join(DOCS, name + '.assets');
  const meta = '<!-- @kiro-start -->\n'
    + `<!-- @kiro-assets: ${assetsDir} -->\n`
    + '<!-- @kiro-end -->\n\n';

  const full = meta + content;
  fs.writeFileSync(path.join(DOCS, name + '.md'), full);
  syncToOutput(name, full);
  res.json({ ok: true });
});

// Delete file
app.delete('/api/files/:name', (req, res) => {
  const name = safeName(req.params.name);
  const fp = path.join(DOCS, name + '.md');
  const assets = path.join(DOCS, name + '.assets');
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
  if (fs.existsSync(assets)) fs.rmSync(assets, { recursive: true });
  const cfg = loadConfig();
  if (cfg.outputPath) {
    const outFp = path.join(cfg.outputPath, name + '.md');
    const outAssets = path.join(cfg.outputPath, name + '.assets');
    if (fs.existsSync(outFp)) fs.unlinkSync(outFp);
    if (fs.existsSync(outAssets)) fs.rmSync(outAssets, { recursive: true });
  }
  res.json({ ok: true });
});

// Upload image
const upload = multer({ storage: multer.memoryStorage() });
app.post('/api/upload/:name', upload.single('image'), (req, res) => {
  const name = safeName(req.params.name);
  const dir = path.join(DOCS, name + '.assets');
  fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(req.file.originalname) || '.png';
  const fname = Date.now() + ext;
  fs.writeFileSync(path.join(dir, fname), req.file.buffer);
  res.json({ url: `/docs/${name}.assets/${fname}` });
});

app.listen(3917, () => console.log('Editor running at http://localhost:3917'));
