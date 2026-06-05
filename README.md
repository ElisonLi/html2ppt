# HTML2PPT

> 将 HTML 页面转换为 PowerPoint 演示文稿的在线工具

[![Node.js](https://img.shields.io/badge/Node.js-14+-green)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 简介

HTML2PPT 是一个轻量级的 HTML 转 PPT 工具。通过编写 HTML + CSS 创建精美的幻灯片，一键导出为标准 PPTX 格式文件。支持本地文件上传和在线项目编辑两种模式，并可将多个 PPT 合并为一个文件。

**适合场景：**
- 用代码快速生成演示文稿
- 批量制作统一风格的 PPT
- 将网页内容转为可离线使用的 PPT
- 在线编写 HTML 并直接转换为 PPT
- 将多个 PPT 合并为一个完整的演示文稿

---

## 功能特点

### 本地上传模式
- 支持完整 HTML/CSS 样式（Flexbox、Grid、渐变、圆角、阴影等）
- 支持外部 CDN 资源（字体图标、图表库等）
- 批量上传最多 40 个 HTML 文件
- 拖拽上传或点击选择文件
- 实时转换进度显示
- 单独下载每个 PPTX 文件

### 在线项目编辑模式
- 创建项目，在线编写 HTML 代码
- 支持连续添加多个 HTML 文件，每个文件对应一页幻灯片
- 项目结束后自动保存为本地文件并转换为 PPT
- 项目数据持久化存储，支持多次编辑

### PPT 合并功能
- 将多个转换完成的 PPTX 文件合并为一个
- 自动处理幻灯片编号、媒体资源、主题样式
- 合并后一键下载

### 转换引擎
- 使用 iframe 加载 HTML，完整保留页面渲染效果
- 支持相对路径的 CSS 文件和图片资源
- 输出标准 Office Open XML 格式（.pptx）

---

## 快速开始

### 环境要求

- Node.js 14.0 或更高版本
- npm 包管理器
- 现代浏览器（Chrome、Edge、Firefox 等）

### 安装

```bash
git clone https://github.com/ElisonLi/html2ppt.git
cd html2ppt
npm install
```

### 运行

```bash
npm start
```

启动后会显示：
```
HTML转PPT服务已启动: http://localhost:3001
```

打开浏览器访问 `http://localhost:3001` 即可使用。

---

## 使用方法

### 方式一：本地上传 HTML 文件

1. 打开工具页面，默认进入「上传文件」模式
2. 点击上传区域或直接拖拽 HTML 文件到页面
3. 支持同时上传最多 40 个 HTML 文件
4. 点击「转换全部为PPT」开始转换
5. 转换完成后，点击每个文件旁边的下载按钮下载 PPTX
6. 如需合并，点击「合并为一个PPT」，合并完成后下载

### 方式二：在线新建项目

1. 切换到「新建项目」模式
2. 输入项目名称，点击「创建项目」
3. 在代码编辑器中粘贴 HTML 代码，点击「添加此文件」
4. 重复步骤 3，添加更多幻灯片
5. 点击「结束项目」，系统自动将所有文件转换为 PPT
6. 转换完成后可选择合并为一个 PPT

### HTML 文件格式要求

每个幻灯片需要包含 `.slide-container` 类的容器元素：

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

### 推荐尺寸

| 比例 | 尺寸 | 适用场景 |
|------|------|----------|
| 16:9 | 960×540px | 标准演示 |
| 16:9 | 1280×720px | 高清演示 |
| 4:3 | 960×720px | 传统投影 |
| 16:9 | 1920×1080px | 全高清演示 |

---

## 项目结构

```
html2ppt/
├── index.html        # Web 前端界面
├── server.js         # Express 后端服务器
├── dom-to-pptx.js    # HTML 转 PPTX 核心转换库
├── merge-pptx.js     # PPTX 合并模块
├── package.json      # 项目配置和依赖
├── test-slide.html   # 示例幻灯片文件
├── uploads/          # 上传文件临时目录（自动创建）
├── modified/         # 注入脚本后的文件目录（自动创建）
├── projects/         # 在线项目数据目录（自动创建）
└── merged/           # 合并后的 PPTX 目录（自动创建）
```

---

## 技术栈

- **前端**：原生 JavaScript、HTML5、CSS3
- **后端**：Node.js、Express、Multer（文件上传）
- **转换**：dom-to-pptx.js（HTML 到 PPTX 转换引擎）
- **合并**：jszip（PPTX ZIP 结构操作）

---

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/upload` | POST | 上传 HTML 文件 |
| `/files` | GET | 获取已处理文件列表 |
| `/preview/:name` | GET | 预览指定文件 |
| `/convert/:name` | GET | 获取注入脚本后的文件 |
| `/api/projects` | POST | 创建新项目 |
| `/api/projects` | GET | 获取项目列表 |
| `/api/projects/:name` | GET | 获取单个项目信息 |
| `/api/projects/:name/files` | POST | 项目中新增 HTML 文件 |
| `/api/projects/:name/finish` | POST | 结束项目 |
| `/api/projects/:name/export` | POST | 导出项目文件到上传目录 |
| `/api/projects/:name/raw/:fileName` | GET | 获取项目原始 HTML 文件 |
| `/api/merge-pptx/upload` | POST | 上传 PPTX 文件进行合并 |
| `/api/merge-pptx/download` | GET | 下载合并后的 PPTX 文件 |

---

## 常见问题

**Q: 转换后样式丢失？**
A: 请确保 HTML 文件中使用了内联样式或 `<style>` 标签定义样式。如果引用了外部 CSS 文件，请确保文件路径正确（本工具支持相对路径的 CSS 文件加载）。

**Q: 支持哪些 CSS 特性？**
A: 支持 Flexbox、Grid、渐变、圆角、阴影、CSS 变量等现代 CSS 特性。复杂动画和交互效果不会被转换。

**Q: 图片如何处理？**
A: 支持三种方式：
- base64 编码的内联图片
- 可直接访问的图片 URL（https://...）
- 相对路径的本地图片（通过 iframe 加载）

**Q: 支持外部 CDN 资源吗？**
A: 支持。HTML 中引用的外部 CDN 资源（如 FontAwesome 图标字体、Chart.js 图表库等）会在转换时正常加载。

**Q: 文件大小有限制吗？**
A: 单个文件最大 50MB，建议控制在合理范围内以保证转换速度。

**Q: 转换失败怎么办？**
A: 检查浏览器控制台的错误信息，常见原因包括：HTML 格式错误、缺少 `.slide-container` 元素、资源加载失败等。

**Q: 如何在多页 PPT 中使用？**
A: 准备多个 HTML 文件，每个文件对应一页幻灯片。上传后批量转换即可获得多个 PPTX 文件，也可以使用合并功能将它们合并为一个。

**Q: 在线编辑的 HTML 和本地上传的效果一样吗？**
A: 一样。在线编辑的 HTML 会先保存为本地文件，然后走与本地上传完全相同的处理流程，确保转换效果一致。

---

## 许可证

[MIT](LICENSE)
