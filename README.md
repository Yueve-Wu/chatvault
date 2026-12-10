<div align="center">
  <img src="web/logo.png" width="96" height="96" alt="ChatVault Logo" />
  <h1>ChatVault · 全平台 AI 对话整理与精美导出工具</h1>
  <p>纯本地离线解析 ChatGPT、Claude、DeepSeek、Kimi、Gemini、豆包对话记录 —— 一键导出 Obsidian Markdown、独立网页、批量 ZIP 与高清知识卡片长图</p>
  <p>
    <a href="https://yueve-tools.pages.dev"><strong>🌐 免安装在线工作台</strong></a> ·
    <a href="https://github.com/Yueve-Wu/chatvault/releases"><strong>🧩 下载 Chrome / Edge 扩展</strong></a> ·
    <a href="https://afdian.com/a/yueve-tools"><strong>⚡ 爱发电主页（轻刃工具工坊）</strong></a>
  </p>
</div>

---

## ✨ 界面实景与核心功能

<p align="center">
  <img src="docs/preview-workbench.png" width="88%" alt="ChatVault 网页工作台实景" />
</p>
<p align="center">
  <img src="docs/preview-longcard.png" width="68%" alt="ChatVault 知识卡片长图预览" />
</p>

日常和 ChatGPT、Claude、DeepSeek 聊出高质量架构方案、脚本或研究笔记后，官方记录往往散落各处、导出 JSON 难读、长对话截图拼接麻烦。

**ChatVault** 提供「免安装网页工作台 + Chrome / Edge 浏览器扩展」双形态，**所有对话解析、ZIP 打包与长图渲染均在本地浏览器完成，对话内容绝不上传任何服务器**。

## 🚀 核心功能

- **多平台一键解析**：支持 ChatGPT (`conversations.json`)、Claude (`conversations.json`)、DeepSeek JSON、通用 Markdown 与自由文本；浏览器扩展支持直接在 ChatGPT / Claude / DeepSeek / Kimi / Gemini / 豆包网页一键提取当前对话。
- **优雅阅读与检索**：全文关键词检索、平台分类筛选、`<think>` 思考过程自动折叠、代码块语言高亮与一键复制。
- **免费开源即用（0 元）**：
  - 单条对话一键导出 **Obsidian 标准 Markdown**（自动生成 `title` / `source` / `model` / `created` / `tags` YAML Frontmatter）
  - 单条导出 **独立可分享 HTML 网页**
  - 在线长图卡片预览与本地文本粘贴导入
- **Pro 永久买断扩展包（39 元 · 最多绑定 3 台设备，网页与扩展通用）**：
  - **批量导出全部对话为标准 `.zip`**：自动按 `YYYY-MM/日期_标题.md` 归档，解压直拖 Obsidian
  - **2x 高清无水印知识卡片长图 PNG**：解锁全部 4 套配色主题（暗夜棱镜 / 极简纸白 / 暖阳笔记 / 极客终端）
  - **干净分页排版 PDF** 与 **多条筛选结果合并专题 Markdown**

## 🧩 安装浏览器扩展（Chrome / Edge）

1. 前往 [Releases 页面](https://github.com/Yueve-Wu/chatvault/releases) 下载最新的 `chatvault-extension-v1.0.0.zip` 并解压到任意本地目录；
2. 打开浏览器扩展管理页（Chrome 输入 `chrome://extensions`，Edge 输入 `edge://extensions`），开启右上角 **「开发者模式」**；
3. 点击 **「加载已解压的扩展程序」**，选择刚才解压的文件夹即可立即在各 AI 对话页右上角使用。

## 🌐 在线免安装使用

直接访问：**https://yueve-tools.pages.dev** （国内无代理直连秒开，支持拖拽上传官方导出的 `conversations.json` 或点击「一键载入示例对话」体验）。

## ⚡ 授权与支持

- 爱发电创作者主页：**https://afdian.com/a/yueve-tools**
- 在爱发电支持 39 元永久 Pro 方案后，打开 [ChatVault 网页工作台](https://yueve-tools.pages.dev) 或浏览器扩展弹窗，直接粘贴 **爱发电订单号** 即可 0 秒自动激活（同一授权支持最多 3 台设备跨端复用）。

## 📄 开源协议

本项目前端工作台与浏览器扩展代码基于 [MIT License](LICENSE) 开源。
