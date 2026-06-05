const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { mergePptx } = require('./merge-pptx.js');

const app = express();
const PORT = 3001;

// 目录
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const MODIFIED_DIR = path.join(__dirname, 'modified');
const PROJECTS_DIR = path.join(__dirname, 'projects');

[UPLOADS_DIR, MODIFIED_DIR, PROJECTS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// 清空目录
function cleanDir(dir) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => fs.unlinkSync(path.join(dir, f)));
}
cleanDir(UPLOADS_DIR);
cleanDir(MODIFIED_DIR);

// Multer
const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, path.extname(file.originalname).toLowerCase() === '.html');
  }
});

// 注入脚本和导出按钮（用于预览页面）
function injectScripts(html, fileName) {
  const exportCode = `
<button id="exportBtn" onclick="exportPPT()" style="position:fixed;top:20px;right:20px;z-index:99999;padding:12px 28px;background:#4361ee;color:#fff;border:none;border-radius:8px;font-size:16px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:none;">\u5bfc\u51fa PPT</button>
<script src="/dom-to-pptx.js"><\/script>
<script>
  window._pptxReady = true;
  async function exportPPT() {
    try {
      document.getElementById('exportBtn').textContent = '\u6b63\u5728\u5bfc\u51fa...';
      document.getElementById('exportBtn').disabled = true;
      await domToPptx.exportToPptx('.slide-container', { fileName: '${fileName}', author: 'HTML2PPT' });
      document.getElementById('exportBtn').textContent = '\u5bfc\u51fa\u5b8c\u6210';
    } catch(e) {
      alert('\u5bfc\u51fa\u5931\u8d25: ' + e.message);
      document.getElementById('exportBtn').textContent = '\u5bfc\u51fa PPT';
      document.getElementById('exportBtn').disabled = false;
    }
  }
<\/script>`;

  if (html.includes('</body>')) {
    return html.replace('</body>', exportCode + '\n</body>');
  }
  return html + exportCode;
}

// 请求体解析
app.use(express.json());

// 静态文件
app.use(express.static(__dirname));

// 上传
app.post('/upload', upload.array('htmlFiles', 40), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: '\u8bf7\u4e0a\u4f20HTML\u6587\u4ef6' });
  }

  const results = req.files.map((file, i) => {
    const seq = String(i + 1).padStart(2, '0');
    const html = fs.readFileSync(file.path, 'utf-8');
    const modified = injectScripts(html, `${seq}.pptx`);
    const modifiedPath = path.join(MODIFIED_DIR, `${seq}.html`);
    fs.writeFileSync(modifiedPath, modified, 'utf-8');
    return { index: i + 1, seq, original: file.originalname, modified: `${seq}.html` };
  });

  res.json({ success: true, count: results.length, files: results });
});

// 文件列表
app.get('/files', (req, res) => {
  try {
    const files = fs.readdirSync(MODIFIED_DIR)
      .filter(f => f.endsWith('.html'))
      .sort()
      .map(f => ({
        name: f,
        seq: path.basename(f, '.html'),
        preview: `/preview/${f}`,
        convert: `/convert/${f}`
      }));
    res.json({ count: files.length, files });
  } catch {
    res.json({ count: 0, files: [] });
  }
});

// 预览
app.get('/preview/:name', (req, res) => {
  const filePath = path.join(MODIFIED_DIR, req.params.name);
  if (!fs.existsSync(filePath)) return res.status(404).send('\u6587\u4ef6\u4e0d\u5b58\u5728');
  res.sendFile(filePath);
});

// 单个转换 - 提供给iframe用
app.get('/convert/:name', (req, res) => {
  const filePath = path.join(MODIFIED_DIR, req.params.name);
  if (!fs.existsSync(filePath)) return res.status(404).send('\u6587\u4ef6\u4e0d\u5b58\u5728');
  res.sendFile(filePath);
});

// 获取原始HTML（项目文件用，不注入脚本）
app.get('/raw/:name', (req, res) => {
  const filePath = path.join(MODIFIED_DIR, req.params.name);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '\u6587\u4ef6\u4e0d\u5b58\u5728' });
  const html = fs.readFileSync(filePath, 'utf-8');
  // 返回原始HTML（去掉注入的脚本）
  const rawHtml = html.replace(/<button id="exportBtn"[\s\S]*?<\/script>\s*<\/script>/g, '');
  res.type('html').send(rawHtml);
});


// 获取项目原始HTML文件（不注入脚本）
app.get('/api/projects/:name/raw/:fileName', (req, res) => {
  const filePath = path.join(PROJECTS_DIR, req.params.name, req.params.fileName);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '文件不存在' });
  const html = fs.readFileSync(filePath, 'utf-8');
  res.type('html').send(html);
});
// ============ 项目管理 API ============

// 创建项目
app.post('/api/projects', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: '\u8bf7\u8f93\u5165\u9879\u76ee\u540d\u79f0' });
  }
  const safeName = name.trim().replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_');
  const projectDir = path.join(PROJECTS_DIR, safeName);
  if (fs.existsSync(projectDir)) {
    return res.status(400).json({ error: '\u9879\u76ee\u540d\u79f0\u5df2\u5b58\u5728' });
  }
  fs.mkdirSync(projectDir, { recursive: true });
  const meta = { name: safeName, displayName: name.trim(), createdAt: new Date().toISOString(), finished: false, files: [] };
  fs.writeFileSync(path.join(projectDir, 'project.json'), JSON.stringify(meta, null, 2), 'utf-8');
  res.json({ success: true, project: meta });
});

// 获取项目列表
app.get('/api/projects', (req, res) => {
  if (!fs.existsSync(PROJECTS_DIR)) return res.json({ projects: [] });
  const dirs = fs.readdirSync(PROJECTS_DIR).filter(d => {
    return fs.existsSync(path.join(PROJECTS_DIR, d, 'project.json'));
  }).map(d => {
    return JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, d, 'project.json'), 'utf-8'));
  });
  res.json({ projects: dirs });
});

// 获取单个项目
app.get('/api/projects/:name', (req, res) => {
  const metaPath = path.join(PROJECTS_DIR, req.params.name, 'project.json');
  if (!fs.existsSync(metaPath)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  res.json(meta);
});

// 项目中新增HTML文件
app.post('/api/projects/:name/files', (req, res) => {
  const { fileName, htmlContent } = req.body;
  const projectDir = path.join(PROJECTS_DIR, req.params.name);
  const metaPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(metaPath)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  if (meta.finished) return res.status(400).json({ error: '\u9879\u76ee\u5df2\u7ed3\u675f\uff0c\u65e0\u6cd5\u65b0\u589e\u6587\u4ef6' });

  const seq = String(meta.files.length + 1).padStart(2, '0');
  const safeFileName = (fileName && fileName.trim()) ? fileName.trim() : 'slide-' + seq;
  const htmlName = safeFileName.endsWith('.html') ? safeFileName : safeFileName + '.html';

  fs.writeFileSync(path.join(projectDir, htmlName), htmlContent || '', 'utf-8');
  meta.files.push({ seq, fileName: htmlName, createdAt: new Date().toISOString() });
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  res.json({ success: true, file: { seq, fileName: htmlName }, totalFiles: meta.files.length });
});

// 结束项目
app.post('/api/projects/:name/finish', (req, res) => {
  const projectDir = path.join(PROJECTS_DIR, req.params.name);
  const metaPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(metaPath)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  if (meta.finished) return res.status(400).json({ error: '\u9879\u76ee\u5df2\u7ed3\u675f' });
  meta.finished = true;
  meta.finishedAt = new Date().toISOString();
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  res.json({ success: true, project: meta });
});

// 将项目文件导入转换列表（只复制原始HTML到uploads，不注入脚本）
app.post('/api/projects/:name/convert', (req, res) => {
  const projectDir = path.join(PROJECTS_DIR, req.params.name);
  const metaPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(metaPath)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));

  cleanDir(UPLOADS_DIR);
  cleanDir(MODIFIED_DIR);

  const results = meta.files.map((f, i) => {
    const seq = String(i + 1).padStart(2, '0');
    const html = fs.readFileSync(path.join(projectDir, f.fileName), 'utf-8');
    // 只复制原始HTML到uploads，不注入脚本（前端convertFile会注入）
    fs.writeFileSync(path.join(UPLOADS_DIR, seq + '.html'), html, 'utf-8');
    return { index: i + 1, seq, original: f.fileName, modified: seq + '.html' };
  });

  res.json({ success: true, count: results.length, files: results });
});

// 删除项目
app.delete('/api/projects/:name', (req, res) => {
  const projectDir = path.join(PROJECTS_DIR, req.params.name);
  if (!fs.existsSync(projectDir)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  fs.rmSync(projectDir, { recursive: true, force: true });
  res.json({ success: true });
});


// ============ 项目导出为本地文件 ============

// 把项目文件保存到 uploads/ 并注入脚本到 modified/（与本地上传完全一致）
app.post('/api/projects/:name/export', (req, res) => {
  const projectDir = path.join(PROJECTS_DIR, req.params.name);
  const metaPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(metaPath)) return res.status(404).json({ error: '\u9879\u76ee\u4e0d\u5b58\u5728' });
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));

  cleanDir(UPLOADS_DIR);
  cleanDir(MODIFIED_DIR);

  const results = meta.files.map((f, i) => {
    const seq = String(i + 1).padStart(2, '0');
    const html = fs.readFileSync(path.join(projectDir, f.fileName), 'utf-8');
    fs.writeFileSync(path.join(UPLOADS_DIR, seq + '.html'), html, 'utf-8');
    const modified = injectScripts(html, seq + '.pptx');
    fs.writeFileSync(path.join(MODIFIED_DIR, seq + '.html'), modified, 'utf-8');
    return { index: i + 1, seq, original: f.fileName, modified: seq + '.html' };
  });

  res.json({ success: true, count: results.length, files: results });
});


// ============ PPTX 合并 API ============

const MERGE_DIR = path.join(__dirname, 'merged');
if (!fs.existsSync(MERGE_DIR)) fs.mkdirSync(MERGE_DIR, { recursive: true });

app.post('/api/merge-pptx', express.json(), async (req, res) => {
  try {
    const { fileNames } = req.body;
    if (!fileNames || !Array.isArray(fileNames) || fileNames.length < 2) {
      return res.status(400).json({ error: '\u8bf7\u9009\u62e9\u81f3\u5c112\u4e2aPPT\u6587\u4ef6' });
    }
    const inputPaths = fileNames.map(name => {
      const p = path.join(MODIFIED_DIR, name.replace('.html', '.pptx').replace('.pptx', '.pptx'));
      return p;
    });
    // PPTX files are generated client-side, not on server
    // We need to receive the actual PPTX blobs from the client
    // So we'll use a different approach: receive files via multipart
    res.status(400).json({ error: '\u8bf7\u4f7f\u7528\u6587\u4ef6\u4e0a\u4f20\u65b9\u5f0f' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Merge uploaded PPTX files
const mergeUpload = multer({
  storage: multer.diskStorage({
    destination: MERGE_DIR,
    filename: (req, file, cb) => cb(null, file.originalname)
  }),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, path.extname(file.originalname).toLowerCase() === '.pptx');
  }
});

app.post('/api/merge-pptx/upload', mergeUpload.array('pptxFiles', 40), async (req, res) => {
  try {
    if (!req.files || req.files.length < 2) {
      return res.status(400).json({ error: '\u8bf7\u4e0a\u4f20\u81f3\u5c112\u4e2aPPTX\u6587\u4ef6' });
    }
    // Sort by originalname to maintain order
    const sortedFiles = req.files.sort((a, b) => a.originalname.localeCompare(b.originalname));
    const inputPaths = sortedFiles.map(f => f.path);
    const outputPath = path.join(MERGE_DIR, '\u5408\u5e76\u6f14\u793a\u6587\u7a3f.pptx');
    
    await mergePptx(inputPaths, outputPath);
    
    // Clean up input files
    inputPaths.forEach(p => { try { fs.unlinkSync(p); } catch(e) {} });
    
    res.json({ success: true, downloadUrl: '/api/merge-pptx/download', fileName: '\u5408\u5e76\u6f14\u793a\u6587\u7a3f.pptx' });
  } catch (e) {
    res.status(500).json({ error: '\u5408\u5e76\u5931\u8d25: ' + e.message });
  }
});

app.get('/api/merge-pptx/download', (req, res) => {
  const filePath = path.join(MERGE_DIR, '\u5408\u5e76\u6f14\u793a\u6587\u7a3f.pptx');
  if (!fs.existsSync(filePath)) return res.status(404).send('\u6587\u4ef6\u4e0d\u5b58\u5728');
  res.download(filePath, '\u5408\u5e76\u6f14\u793a\u6587\u7a3f.pptx');
});

app.listen(PORT, () => {
  console.log('HTML\u8f6cPPT\u670d\u52a1\u5df2\u542f\u52a8: http://localhost:' + PORT);
});

// 全局错误处理
process.on('uncaughtException', (err) => {
  console.error('\u672a\u6355\u83b7\u7684\u5f02\u5e38:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\u672a\u5904\u7406\u7684Promise\u62d2\u7edd:', reason);
});