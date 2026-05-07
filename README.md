# HTML2PPT

> 将 HTML 页面转换为 PowerPoint 演示文稿的在线工具  
> An online tool to convert HTML pages to PowerPoint presentations

[![Node.js](https://img.shields.io/badge/Node.js-14+-green)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 简介 | Introduction

### 中文

HTML2PPT 是一个轻量级的 HTML 转 PPT 工具。通过编写 HTML + CSS 创建精美的幻灯片，一键导出为标准 PPTX 格式文件。

**适合场景：**
- 用代码快速生成演示文稿
- 批量制作统一风格的 PPT
- 将网页内容转为可离线使用的 PPT

### English

HTML2PPT is a lightweight HTML to PPT conversion tool. Create beautiful slides by writing HTML + CSS, and export them to standard PPTX format files with one click.

**Use Cases:**
- Quickly generate presentations with code
- Batch produce PPTs with unified style
- Convert web content to offline PPTs

---

## 功能特点 | Features

### 中文

- 支持完整 HTML/CSS 样式（Flexbox、渐变、阴影等）
- 批量上传最多 40 个 HTML 文件
- 实时转换进度显示
- 单独下载每个 PPTX 文件
- 输出标准 Office Open XML 格式

### English

- Full HTML/CSS style support (Flexbox, gradients, shadows, etc.)
- Batch upload up to 40 HTML files
- Real-time conversion progress display
- Download each PPTX file individually
- Output in standard Office Open XML format

---

## 快速开始 | Quick Start

### 安装 | Installation

```bash
git clone https://github.com/ElisonLi/html2ppt.git
cd html2ppt
npm install
```

### 运行 | Run

```bash
npm start
```

打开浏览器访问 `http://localhost:3001`  
Open browser and visit `http://localhost:3001`

---

## 使用方法 | Usage

### 1. 创建 HTML 文件 | Create HTML File

每个幻灯片需要包含 `.slide-container` 类的容器元素：  
Each slide needs a container element with the `.slide-container` class:

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>我的幻灯片</title>
  <style>
    .slide-container {
      width: 960px;
      height: 540px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      color: #fff;
      font-family: 'Microsoft YaHei', sans-serif;
    }
    .slide-container h1 { font-size: 48px; }
  </style>
</head>
<body>
  <div class="slide-container">
    <h1>Hello World</h1>
  </div>
</body>
</html>
```

### 2. 上传并转换 | Upload and Convert

1. 打开工具页面 | Open the tool page
2. 拖拽或点击上传 HTML 文件 | Drag or click to upload HTML files
3. 点击「转换全部为PPT」 | Click "Convert All to PPT"
4. 下载生成的 PPTX 文件 | Download the generated PPTX files

---

## 项目结构 | Project Structure

```
html2ppt/
├── dom-to-pptx.js    # 转换核心库 | Core conversion library
├── index.html        # Web 界面 | Web interface
├── server.js         # Express 服务器 | Express server
├── package.json      # 项目配置 | Project configuration
└── test-slide.html   # 示例文件 | Example file
```

---

## 技术栈 | Tech Stack

### 中文

- **前端**：原生 JavaScript、HTML5、CSS3
- **后端**：Node.js、Express
- **转换**：dom-to-pptx.js

### English

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Node.js, Express
- **Conversion**: dom-to-pptx.js

---

## 截图 | Screenshots

```
+------------------------------------------+
|         HTML 转 PPT 工具                  |
+------------------------------------------+
|  [点击或拖拽上传HTML文件]                   |
|   支持同时上传最多40个HTML文件              |
+------------------------------------------+
|  已上传文件 (2)                           |
|  01 demo.html      [已完成]    [下载]     |
|  02 intro.html     [已完成]    [下载]     |
+------------------------------------------+
|  [清空]    [转换全部为PPT]                 |
+------------------------------------------+
```

---

## 常见问题 | FAQ

**Q: 转换后样式丢失？ | Styles lost after conversion?**  
A: 使用内联样式或 `<style>` 标签，外部 CSS 文件无法加载。  
A: Use inline styles or `<style>` tags; external CSS files cannot be loaded.

**Q: 支持哪些样式？ | What styles are supported?**  
A: 支持 Flexbox、Grid、渐变、圆角、阴影等现代 CSS 特性。  
A: Supports Flexbox, Grid, gradients, border-radius, shadows and other modern CSS features.

**Q: 图片如何处理？ | How to handle images?**  
A: 建议使用 base64 编码或可直接访问的图片 URL。  
A: Recommend using base64 encoding or directly accessible image URLs.

---

## 许可证 | License

[MIT](LICENSE)
