const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// 目录
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const MODIFIED_DIR = path.join(__dirname, 'modified');

[UPLOADS_DIR, MODIFIED_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// 清空目录
function cleanDir(dir) {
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

// 注入脚本和导出按钮
function injectScripts(html, fileName) {
  const exportCode = `
<button id="exportBtn" onclick="exportPPT()" style="position:fixed;top:20px;right:20px;z-index:99999;padding:12px 28px;background:#4361ee;color:#fff;border:none;border-radius:8px;font-size:16px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:none;">导出 PPT</button>
<script src="/dom-to-pptx.js"><\/script>
<script>
  async function exportPPT() {
    try {
      document.getElementById('exportBtn').textContent = '正在导出...';
      document.getElementById('exportBtn').disabled = true;
      await domToPptx.exportToPptx('.slide-container', { fileName: '${fileName}', author: 'HTML2PPT' });
      document.getElementById('exportBtn').textContent = '导出完成';
    } catch(e) {
      alert('导出失败: ' + e.message);
      document.getElementById('exportBtn').textContent = '导出 PPT';
      document.getElementById('exportBtn').disabled = false;
    }
  }
<\/script>`;

  if (html.includes('</body>')) {
    return html.replace('</body>', exportCode + '\n</body>');
  }
  return html + exportCode;
}

// 静态文件
app.use(express.static(__dirname));

// 上传
app.post('/upload', upload.array('htmlFiles', 40), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: '请上传HTML文件' });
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
  if (!fs.existsSync(filePath)) return res.status(404).send('文件不存在');
  res.sendFile(filePath);
});

// 单个转换 - 提供给iframe用
app.get('/convert/:name', (req, res) => {
  const filePath = path.join(MODIFIED_DIR, req.params.name);
  if (!fs.existsSync(filePath)) return res.status(404).send('文件不存在');
  res.sendFile(filePath);
});

app.listen(PORT, () => {
  console.log(`HTML转PPT服务已启动: http://localhost:${PORT}`);
});

// 全局错误处理
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
});
