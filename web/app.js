const STORAGE_LICENSE_KEY = "chatvault_license_v1";
const STORAGE_DEVICE_KEY = "chatvault_device_id_v1";
const PRODUCT_ID = "CHATVAULT";

const SAMPLE_CONVERSATIONS = [
  {
    id: "sample-1",
    source: "DeepSeek",
    title: "用 Cloudflare Pages + Workers 搭建全自动发码架构",
    createdAt: "2026-12-10T22:15:00+08:00",
    model: "DeepSeek-R1",
    messages: [
      {
        role: "user",
        text: "个人开发者做单次买断的小工具，如何在不自己搭重服务器的前提下，做到用户付款后 0 秒自动发激活码并支持离线验签？",
      },
      {
        role: "assistant",
        thinking:
          "1. 需求拆解：低运维成本、国内直连可用、幂等订单处理、支持断网离线缓存凭证。\n2. 技术选型：Cloudflare Pages Functions (_worker.js) + KV 存储，静态前端与授权接口同源部署，避免跨域复杂性。\n3. 容错：Webhook 推送可能存在延迟，客户端输入订单号时增加实时 OpenAPI 补查兜底。",
        text: `可以采用 **「同源边缘函数 + KV 双向索引 + HMAC 离线凭证」** 三层轻量架构：

### 1. 双向索引与幂等发码
收到支付回调（Webhook）时，用 \`order:<订单号>\` 和 \`key:<激活码>\` 双向写入 KV，重复回调直接命中旧码，防止一单多发。

### 2. 订单号实时兜底查询
如果回调因网络延迟晚了几秒，用户直接粘贴订单号激活时，服务端现场调用平台查单接口验真，查到有效已支付订单立刻现场发码。

\`\`\`javascript
// 服务端生成绑定设备的 HMAC-SHA256 签名凭证
const token = await signLicenseToken({
  k: licenseKey,
  p: "CHATVAULT",
  d: deviceId,
  iat: Math.floor(Date.now() / 1000),
}, env.LICENSE_SIGNING_SECRET);
\`\`\`

### 3. 一份授权支持 3 台设备
| 能力项 | 免费开源版 | 买断 Pro 版 |
| :--- | :--- | :--- |
| 本地解析与检索 | 支持 | 支持 |
| 单条 Obsidian MD | 支持 | 支持 |
| 全量按年月 ZIP 归档 | - | 支持（无限次） |
| 2x 无水印长图 & PDF | 水印预览 | 全主题无水印 |`,
      },
    ],
  },
  {
    id: "sample-2",
    source: "Claude",
    title: "Obsidian 双链知识库目录设计最佳实践",
    createdAt: "2026-12-09T18:40:00+08:00",
    model: "Claude Sonnet",
    messages: [
      {
        role: "user",
        text: "我的 AI 对话记录越来越多，直接丢进 Obsidian 很容易变垃圾堆，怎么用最简单的目录和 Frontmatter 管起来？",
      },
      {
        role: "assistant",
        text: `别按复杂的学科树建几十层文件夹，推荐 **「时间切片 + 状态属性」** 两层法则：

- **物理目录只按年月分**：例如 \`2026-12/2026-12-09_Obsidian知识库设计.md\`，避免纠结归类；
- **YAML Frontmatter 放元信息**：固定写入 \`source\`、\`created\`、\`tags\` 和 \`model\`，方便 Dataview 自动汇总；
- **只把高价值结论抽成卡片**：其余原始对话留档作只读检索底稿即可。`,
      },
    ],
  },
  {
    id: "sample-3",
    source: "ChatGPT",
    title: "Python 批量清理重复截图的跨平台脚本",
    createdAt: "2026-12-08T10:20:00+08:00",
    model: "GPT-5",
    messages: [
      {
        role: "user",
        text: "写一个只用 Python 标准库按 SHA-256 找出重复文件的安全预览脚本，先打印不删除。",
      },
      {
        role: "assistant",
        text: `下面这段脚本仅扫描并打印重复文件路径与可节省空间，**默认不做任何删除操作**：

\`\`\`python
import hashlib
from pathlib import Path
from collections import defaultdict

def find_duplicates(folder: str):
    groups = defaultdict(list)
    for p in Path(folder).rglob("*"):
        if p.is_file():
            h = hashlib.sha256(p.read_bytes()).hexdigest()
            groups[h].append(p)
    for h, paths in groups.items():
        if len(paths) > 1:
            print(f"[重复 {len(paths)} 份] {h[:10]} ->", [str(x) for x in paths])
\`\`\``,
      },
    ],
  },
];

const state = {
  conversations: [],
  filtered: [],
  activeId: null,
  sourceFilter: "all",
  searchQuery: "",
  license: null,
  lastRenderedPngUrl: null,
  lastRenderedFilename: "chatvault-card.png",
};

const els = {
  fileInput: document.getElementById("fileInput"),
  dropzone: document.getElementById("dropzone"),
  pasteBtn: document.getElementById("pasteBtn"),
  sampleBtn: document.getElementById("sampleBtn"),
  searchInput: document.getElementById("searchInput"),
  filterPills: document.getElementById("filterPills"),
  convCount: document.getElementById("convCount"),
  convTotalMsgs: document.getElementById("convTotalMsgs"),
  convList: document.getElementById("convList"),
  readerTitle: document.getElementById("readerTitle"),
  readerMeta: document.getElementById("readerMeta"),
  messagesContainer: document.getElementById("messagesContainer"),
  exportMdBtn: document.getElementById("exportMdBtn"),
  exportHtmlBtn: document.getElementById("exportHtmlBtn"),
  pngThemeSelect: document.getElementById("pngThemeSelect"),
  exportPngBtn: document.getElementById("exportPngBtn"),
  exportZipBtn: document.getElementById("exportZipBtn"),
  exportPdfBtn: document.getElementById("exportPdfBtn"),
  exportMergeBtn: document.getElementById("exportMergeBtn"),
  proBadge: document.getElementById("proBadge"),
  unlockBtn: document.getElementById("unlockBtn"),
  proModal: document.getElementById("proModal"),
  closeProModalBtn: document.getElementById("closeProModalBtn"),
  licenseInput: document.getElementById("licenseInput"),
  activateSubmitBtn: document.getElementById("activateSubmitBtn"),
  activateStatus: document.getElementById("activateStatus"),
  activeKeyCard: document.getElementById("activeKeyCard"),
  activeKeyDisplay: document.getElementById("activeKeyDisplay"),
  activeDevicesDisplay: document.getElementById("activeDevicesDisplay"),
  copyKeyBtn: document.getElementById("copyKeyBtn"),
  pasteModal: document.getElementById("pasteModal"),
  closePasteModalBtn: document.getElementById("closePasteModalBtn"),
  pasteTitleInput: document.getElementById("pasteTitleInput"),
  pasteTextarea: document.getElementById("pasteTextarea"),
  pasteSubmitBtn: document.getElementById("pasteSubmitBtn"),
  pngPreviewModal: document.getElementById("pngPreviewModal"),
  closePngModalBtn: document.getElementById("closePngModalBtn"),
  pngPreviewImg: document.getElementById("pngPreviewImg"),
  pngDownloadBtn: document.getElementById("pngDownloadBtn"),
  pngUpgradeTip: document.getElementById("pngUpgradeTip"),
  toast: document.getElementById("toast"),
};

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function getDeviceId() {
  let id = localStorage.getItem(STORAGE_DEVICE_KEY);
  if (!id) {
    const buf = new Uint8Array(12);
    crypto.getRandomValues(buf);
    id = "web-" + Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(STORAGE_DEVICE_KEY, id);
  }
  return id;
}

function isProActive() {
  return Boolean(state.license?.license_key && state.license?.token);
}

function refreshProUI() {
  if (isProActive()) {
    els.proBadge.textContent = "Pro 永久版已激活";
    els.proBadge.classList.add("pro");
    els.unlockBtn.textContent = "查看授权 / 设备";
    els.activeKeyCard.style.display = "flex";
    els.activeKeyDisplay.textContent = state.license.license_key;
    const bound = state.license.bound_devices || 1;
    const maxDev = state.license.max_devices || 3;
    els.activeDevicesDisplay.textContent = `当前已绑定 ${bound} / ${maxDev} 台设备（凭激活码可在其他设备继续激活）`;
  } else {
    els.proBadge.textContent = "免费开源版";
    els.proBadge.classList.remove("pro");
    els.unlockBtn.textContent = "解锁永久 Pro（39元）";
    els.activeKeyCard.style.display = "none";
  }
}

async function restoreAndVerifyLicense() {
  try {
    const raw = localStorage.getItem(STORAGE_LICENSE_KEY);
    if (!raw) {
      refreshProUI();
      return;
    }
    const parsed = JSON.parse(raw);
    if (!parsed?.license_key) {
      refreshProUI();
      return;
    }
    state.license = parsed;
    refreshProUI();

    const resp = await fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: parsed.license_key,
        product: PRODUCT_ID,
        device_id: getDeviceId(),
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.valid) {
        state.license = {
          ...parsed,
          bound_devices: data.bound_devices,
          max_devices: data.max_devices,
        };
        localStorage.setItem(STORAGE_LICENSE_KEY, JSON.stringify(state.license));
        refreshProUI();
      } else {
        localStorage.removeItem(STORAGE_LICENSE_KEY);
        state.license = null;
        refreshProUI();
      }
    } else if (resp.status === 404 || resp.status === 403) {
      localStorage.removeItem(STORAGE_LICENSE_KEY);
      state.license = null;
      refreshProUI();
    }
  } catch {
    // Keep offline cached token if network is unavailable
    refreshProUI();
  }
}

function requireProOrOpenModal() {
  if (isProActive()) return true;
  els.proModal.classList.add("open");
  els.activateStatus.textContent = "该功能属于 Pro 永久买断版（39 元支持最多 3 台设备），支持订单号 0 秒自动激活。";
  els.activateStatus.className = "status-msg";
  return false;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateStr(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || "").slice(0, 10) || "未知日期";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day} ${hh}:${mm}`;
  } catch {
    return "未知日期";
  }
}

function safeFileSlug(title) {
  return (
    String(title || "conversation")
      .replace(/[\\/:*?"<>|\r\n]+/g, "_")
      .replace(/\s+/g, "_")
      .slice(0, 56)
      .replace(/^_+|_+$/g, "") || "conversation"
  );
}

// -------- Parsers (ChatGPT / Claude / DeepSeek / Text) --------

function extractTextFromParts(content) {
  if (!content) return "";
  if (typeof content === "string") return content;
  if (Array.isArray(content.parts)) {
    return content.parts
      .map((p) => {
        if (typeof p === "string") return p;
        if (p && typeof p.text === "string") return p.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (typeof content.text === "string") return content.text;
  if (Array.isArray(content)) {
    return content
      .map((c) => (typeof c === "string" ? c : c?.text || ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function parseChatGptItem(item, idx) {
  const mapping = item.mapping || {};
  const chain = [];
  let nodeId = item.current_node;
  const visited = new Set();

  if (nodeId && mapping[nodeId]) {
    while (nodeId && mapping[nodeId] && !visited.has(nodeId)) {
      visited.add(nodeId);
      chain.push(mapping[nodeId]);
      nodeId = mapping[nodeId].parent;
    }
    chain.reverse();
  } else {
    for (const key of Object.keys(mapping)) {
      chain.push(mapping[key]);
    }
  }

  const messages = [];
  for (const node of chain) {
    const msg = node?.message;
    if (!msg) continue;
    const role = msg.author?.role;
    if (role !== "user" && role !== "assistant") continue;
    const text = extractTextFromParts(msg.content).trim();
    if (!text) continue;
    messages.push({ role, text });
  }

  if (!messages.length) return null;
  const ts = item.create_time ? new Date(item.create_time * 1000).toISOString() : new Date().toISOString();
  return {
    id: item.id || `cgpt-${idx}-${Date.now()}`,
    source: "ChatGPT",
    title: item.title || `ChatGPT 对话 ${idx + 1}`,
    createdAt: ts,
    model: item.default_model_slug || "ChatGPT",
    messages,
  };
}

function parseClaudeItem(item, idx) {
  const rawMsgs = item.chat_messages || item.messages || [];
  const messages = [];
  for (const m of rawMsgs) {
    const sender = String(m.sender || m.role || "").toLowerCase();
    const role = sender === "human" || sender === "user" ? "user" : sender === "assistant" ? "assistant" : null;
    if (!role) continue;

    let thinking = "";
    let text = "";
    if (Array.isArray(m.content)) {
      const parts = [];
      for (const blk of m.content) {
        if (blk?.type === "thinking" && blk.thinking) {
          thinking += (thinking ? "\n" : "") + blk.thinking;
        } else if (typeof blk?.text === "string") {
          parts.push(blk.text);
        }
      }
      text = parts.join("\n").trim();
    } else {
      text = String(m.text || m.content || "").trim();
    }
    if (!text && !thinking) continue;
    messages.push({ role, text, thinking });
  }

  if (!messages.length) return null;
  return {
    id: item.uuid || item.id || `claude-${idx}-${Date.now()}`,
    source: "Claude",
    title: item.name || item.title || `Claude 对话 ${idx + 1}`,
    createdAt: item.created_at || new Date().toISOString(),
    model: item.model || "Claude",
    messages,
  };
}

function parseDeepSeekItem(item, idx) {
  const messages = [];
  if (Array.isArray(item.messages)) {
    for (const m of item.messages) {
      const r = String(m.role || "").toLowerCase();
      if (r !== "user" && r !== "assistant") continue;
      const text = String(m.content || m.text || "").trim();
      const thinking = String(m.reasoning_content || "").trim();
      if (text || thinking) messages.push({ role: r, text, thinking });
    }
  } else if (item.mapping && typeof item.mapping === "object") {
    for (const key of Object.keys(item.mapping)) {
      const node = item.mapping[key]?.message;
      if (!node) continue;
      const r = String(node.role || "").toLowerCase();
      if (r !== "user" && r !== "assistant") continue;
      const text = String(node.content || "").trim();
      const thinking = String(node.reasoning_content || "").trim();
      if (text || thinking) messages.push({ role: r, text, thinking });
    }
  }
  if (!messages.length) return null;
  return {
    id: item.id || `ds-${idx}-${Date.now()}`,
    source: "DeepSeek",
    title: item.title || `DeepSeek 对话 ${idx + 1}`,
    createdAt: item.inserted_at || item.created_at || new Date().toISOString(),
    model: "DeepSeek",
    messages,
  };
}

function parseJsonExport(rawText, filename = "") {
  const parsed = JSON.parse(rawText);
  const arr = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.conversations)
    ? parsed.conversations
    : [parsed];
  const out = [];

  arr.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    if (Array.isArray(item.chat_messages)) {
      const c = parseClaudeItem(item, idx);
      if (c) out.push(c);
    } else if (item.mapping && (item.current_node || Object.values(item.mapping)[0]?.message?.author)) {
      const c = parseChatGptItem(item, idx);
      if (c) out.push(c);
    } else if (Array.isArray(item.messages) || item.mapping) {
      const isDs =
        /deepseek/i.test(filename) ||
        JSON.stringify(item).includes("reasoning_content") ||
        Boolean(item.inserted_at);
      const c = isDs ? parseDeepSeekItem(item, idx) : parseClaudeItem(item, idx);
      if (c) {
        if (!isDs && c.source === "Claude" && !item.chat_messages) c.source = "Text";
        out.push(c);
      }
    }
  });
  return out;
}

function parseTextConversation(rawText, titleHint = "") {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
  const roleRegex = /^(?:#{1,4}\s*)?(?:\*\*)?(User|Human|You|用户|提问|Me|Assistant|AI|ChatGPT|Claude|DeepSeek|回答|模型)(?:\*\*)?\s*[:：]\s*(.*)$/i;
  const messages = [];
  let curRole = null;
  let buf = [];

  const flush = () => {
    const joined = buf.join("\n").trim();
    if (joined) {
      messages.push({ role: curRole || "assistant", text: joined });
    }
    buf = [];
  };

  for (const line of lines) {
    const m = line.match(roleRegex);
    if (m) {
      flush();
      const label = m[1].toLowerCase();
      curRole = ["user", "human", "you", "用户", "提问", "me"].includes(label) ? "user" : "assistant";
      if (m[2]) buf.push(m[2]);
    } else {
      buf.push(line);
    }
  }
  flush();

  if (!messages.length) {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) return [];
    messages.push({ role: "assistant", text: trimmed });
  }

  const firstTitle =
    titleHint.trim() ||
    messages[0].text.replace(/[#`*>\n]+/g, " ").trim().slice(0, 34) ||
    "导入的文本对话";

  return [
    {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      source: "Text",
      title: firstTitle,
      createdAt: new Date().toISOString(),
      model: "Markdown/Text",
      messages,
    },
  ];
}

// -------- Markdown Safe Renderer --------

function formatInline(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code class="inline">$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return s;
}

function renderMarkdownBlock(mdText, thinkText = "") {
  let htmlOut = "";
  if (thinkText && thinkText.trim()) {
    htmlOut += `<details class="think-box"><summary>展开模型思考过程（${thinkText.trim().length} 字）</summary><div class="think-content">${escapeHtml(
      thinkText.trim()
    )}</div></details>`;
  }

  // Extract fenced code blocks first so inline formatting doesn't touch code
  const codePlaceholders = [];
  let cleaned = String(mdText || "").replace(/<think>([\s\S]*?)<\/think>/gi, (_, inner) => {
    if (inner.trim()) {
      htmlOut += `<details class="think-box"><summary>展开模型思考过程（${inner.trim().length} 字）</summary><div class="think-content">${escapeHtml(
        inner.trim()
      )}</div></details>`;
    }
    return "";
  });

  cleaned = cleaned.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codePlaceholders.length;
    const safeLang = escapeHtml(lang || "text");
    const safeCode = escapeHtml(code.replace(/\n$/, ""));
    codePlaceholders.push(
      `<div class="code-block"><div class="code-head"><span>${safeLang}</span><button class="copy-code-btn" type="button" data-code-idx="${idx}">复制代码</button></div><pre><code>${safeCode}</code></pre></div>`
    );
    return `\n@@CODE_BLOCK_${idx}@@\n`;
  });

  const lines = cleaned.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const codeMatch = trimmed.match(/^@@CODE_BLOCK_(\d+)@@$/);
    if (codeMatch) {
      htmlOut += codePlaceholders[Number(codeMatch[1])] || "";
      i++;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      htmlOut += `<h${level}>${formatInline(hMatch[2])}</h${level}>`;
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(formatInline(lines[i].trim().replace(/^>\s?/, "")));
        i++;
      }
      htmlOut += `<blockquote>${quoteLines.join("<br/>")}</blockquote>`;
      continue;
    }

    // Markdown Table
    if (trimmed.includes("|") && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
      const parseRow = (r) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      htmlOut += `<table><thead><tr>${headers.map((h) => `<th>${formatInline(h)}</th>`).join("")}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${formatInline(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`;
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^[-*+]\s+/, ""))}</li>`);
        i++;
      }
      htmlOut += `<ul>${items.join("")}</ul>`;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i++;
      }
      htmlOut += `<ol>${items.join("")}</ol>`;
      continue;
    }

    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^@@CODE_BLOCK_\d+@@$/.test(lines[i].trim()) &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(formatInline(lines[i].trim()));
      i++;
    }
    htmlOut += `<p>${pLines.join("<br/>")}</p>`;
  }

  return { html: htmlOut, rawCodes: extractRawCodes(mdText) };
}

function extractRawCodes(mdText) {
  const list = [];
  String(mdText || "").replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, (_, code) => {
    list.push(code.replace(/\n$/, ""));
    return "";
  });
  return list;
}

// -------- Exporters (MD / HTML / Native ZIP / Canvas PNG) --------

function conversationToObsidianMd(conv) {
  const dateOnly = formatDateStr(conv.createdAt).slice(0, 10);
  const frontmatter = [
    "---",
    `title: "${String(conv.title).replace(/"/g, '\\"')}"`,
    `source: ${conv.source}`,
    `model: "${String(conv.model || conv.source).replace(/"/g, '\\"')}"`,
    `created: ${dateOnly}`,
    `tags: [ai-chat, ${String(conv.source).toLowerCase()}]`,
    "---",
    "",
    `# ${conv.title}`,
    "",
  ].join("\n");

  const body = conv.messages
    .map((m) => {
      const label = m.role === "user" ? "## 🧑 用户提问" : "## 🤖 AI 回答";
      let content = "";
      if (m.thinking && m.thinking.trim()) {
        content += `> [!note]- 思考过程\n> ${m.thinking.trim().replace(/\n/g, "\n> ")}\n\n`;
      }
      content += m.text;
      return `${label}\n\n${content}`;
    })
    .join("\n\n---\n\n");

  return frontmatter + body + "\n";
}

function conversationToStandaloneHtml(conv) {
  const msgHtml = conv.messages
    .map((m) => {
      const rendered = renderMarkdownBlock(m.text, m.thinking).html;
      const cls = m.role === "user" ? "user" : "assistant";
      const label = m.role === "user" ? "用户提问" : `AI 回答 (${escapeHtml(conv.model || conv.source)})`;
      return `<div class="card ${cls}"><div class="role">${label}</div><div class="body">${rendered}</div></div>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /><title>${escapeHtml(conv.title)}</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:32px 18px;line-height:1.7}
.wrap{max-width:860px;margin:0 auto}
h1{font-size:22px;margin:0 0 6px}
.meta{font-size:12px;color:#94a3b8;margin-bottom:20px}
.card{border:1px solid #334155;border-radius:12px;padding:16px 18px;margin-bottom:14px;background:#1e293b}
.card.user{background:#12233b;border-color:#0284c7}
.role{font-size:12px;font-weight:700;margin-bottom:8px;color:#fbbf24}
.card.user .role{color:#38bdf8}
.code-block{background:#090e1a;border:1px solid #334155;border-radius:8px;margin:10px 0;overflow:hidden}
.code-head{padding:4px 10px;background:#1e293b;font-size:11px;color:#94a3b8;display:flex;justify-content:space-between}
.copy-code-btn{display:none}
pre{margin:0;padding:12px;overflow-x:auto;font-size:13px}
code.inline{background:#0f172a;padding:1px 6px;border-radius:5px;color:#7dd3fc}
table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #334155;padding:6px 10px}
</style></head>
<body><div class="wrap"><h1>${escapeHtml(conv.title)}</h1><div class="meta">${escapeHtml(
    conv.source
  )} · ${escapeHtml(formatDateStr(conv.createdAt))} · 由 ChatVault 导出</div>${msgHtml}</div></body></html>`;
}

// Pure JS Store-mode ZIP builder with CRC32 + UTF-8 flag (0x0800)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBlob(files) {
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const dataBytes = enc.encode(file.content);
    const crc = crc32(dataBytes);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Stored (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, dataBytes);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    centralParts.push(ch);
    offset += lh.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const c of centralParts) centralSize += c.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// -------- Canvas Long Card PNG Renderer --------

const PNG_THEMES = {
  "dark-prism": {
    bg: "#0b1120",
    cardUser: "#12233b",
    cardAi: "#162033",
    border: "#2a3954",
    title: "#f8fafc",
    text: "#e2e8f0",
    muted: "#94a3b8",
    accentUser: "#38bdf8",
    accentAi: "#fbbf24",
  },
  "paper-white": {
    bg: "#f8fafc",
    cardUser: "#eff6ff",
    cardAi: "#ffffff",
    border: "#cbd5e1",
    title: "#0f172a",
    text: "#1e293b",
    muted: "#64748b",
    accentUser: "#0284c7",
    accentAi: "#d97706",
  },
  "warm-note": {
    bg: "#fbf7ef",
    cardUser: "#fef3c7",
    cardAi: "#fffdf8",
    border: "#e5d8bd",
    title: "#292524",
    text: "#44403c",
    muted: "#78716c",
    accentUser: "#b45309",
    accentAi: "#0f766e",
  },
  "terminal-green": {
    bg: "#07100c",
    cardUser: "#0d2118",
    cardAi: "#0b1812",
    border: "#1c4532",
    title: "#6ee7b7",
    text: "#d1fae5",
    muted: "#6ee7b7",
    accentUser: "#34d399",
    accentAi: "#fbbf24",
  },
};

function wrapCanvasLines(ctx, text, maxWidth) {
  const paragraphs = String(text || "").split("\n");
  const lines = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function stripMarkdownForCanvas(raw) {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```[a-zA-Z0-9_-]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\|?[\s:-]+\|[\s|:-]*$/gm, "")
    .replace(/^\|(.+)\|$/gm, (_, row) => row.split("|").map((c) => c.trim()).filter(Boolean).join(" · "))
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderLongCardDataUrl(conv, themeId, includeWatermark) {
  const theme = PNG_THEMES[themeId] || PNG_THEMES["dark-prism"];
  const width = 920;
  const scale = 2;
  const padX = 48;
  const innerWidth = width - padX * 2;
  const cardPad = 24;
  const textMaxW = innerWidth - cardPad * 2;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  mctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  const titleLines = wrapCanvasLines(mctx, conv.title, innerWidth);

  const blocks = [];
  let cursorY = 48 + titleLines.length * 38 + 46;

  mctx.font = "17px system-ui, -apple-system, sans-serif";
  for (const msg of conv.messages) {
    const cleanText = stripMarkdownForCanvas(msg.text);
    const lines = wrapCanvasLines(mctx, cleanText, textMaxW);
    const boxH = 38 + lines.length * 27 + 22;
    blocks.push({ role: msg.role, lines, y: cursorY, h: boxH });
    cursorY += boxH + 18;
  }

  const totalHeight = Math.min(cursorY + 64, 12000);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, totalHeight);

  // Header
  ctx.fillStyle = theme.title;
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  let ty = 64;
  for (const tl of titleLines) {
    ctx.fillText(tl, padX, ty);
    ty += 38;
  }

  ctx.fillStyle = theme.muted;
  ctx.font = "14px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${conv.source} · ${formatDateStr(conv.createdAt)} · ChatVault`, padX, ty + 4);

  // Message blocks
  for (const blk of blocks) {
    if (blk.y + blk.h > totalHeight - 50) break;
    ctx.fillStyle = blk.role === "user" ? theme.cardUser : theme.cardAi;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.roundRect(padX, blk.y, innerWidth, blk.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = blk.role === "user" ? theme.accentUser : theme.accentAi;
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(blk.role === "user" ? "用户提问" : "AI 回答", padX + cardPad, blk.y + 28);

    ctx.fillStyle = theme.text;
    ctx.font = "17px system-ui, -apple-system, sans-serif";
    let ly = blk.y + 58;
    for (const ln of blk.lines) {
      if (ln) ctx.fillText(ln, padX + cardPad, ly);
      ly += 27;
    }
  }

  // Watermark in free preview
  if (includeWatermark) {
    ctx.save();
    ctx.translate(width / 2, totalHeight / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (let wy = -totalHeight; wy < totalHeight; wy += 240) {
      ctx.fillText("ChatVault 免费预览 · yueve-tools.pages.dev", 0, wy);
    }
    ctx.restore();
  }

  ctx.fillStyle = theme.muted;
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("轻刃工具工坊 · https://yueve-tools.pages.dev", padX, totalHeight - 24);

  return canvas.toDataURL("image/png");
}

// -------- UI Rendering & Filtering --------

function getActiveConversation() {
  return state.conversations.find((c) => c.id === state.activeId) || state.filtered[0] || null;
}

function applyFilter() {
  const q = state.searchQuery.trim().toLowerCase();
  state.filtered = state.conversations.filter((c) => {
    if (state.sourceFilter !== "all" && c.source !== state.sourceFilter) return false;
    if (!q) return true;
    if (c.title.toLowerCase().includes(q)) return true;
    return c.messages.some((m) => m.text.toLowerCase().includes(q));
  });

  if (!state.filtered.some((c) => c.id === state.activeId)) {
    state.activeId = state.filtered[0]?.id || null;
  }

  renderSidebar();
  renderReader();
}

function renderSidebar() {
  const totalMsgs = state.filtered.reduce((acc, c) => acc + c.messages.length, 0);
  els.convCount.textContent = `${state.filtered.length} 条对话`;
  els.convTotalMsgs.textContent = `${totalMsgs} 条消息`;

  if (!state.filtered.length) {
    els.convList.innerHTML = `<div style="padding:16px;font-size:13px;color:#94a3b8;text-align:center;">没有匹配的对话记录</div>`;
    return;
  }

  els.convList.innerHTML = state.filtered
    .map((c) => {
      const activeCls = c.id === state.activeId ? " active" : "";
      return `<button class="conv-item${activeCls}" type="button" data-id="${escapeHtml(c.id)}">
        <div class="conv-item-title">${escapeHtml(c.title)}</div>
        <div class="conv-item-meta"><span>${escapeHtml(c.source)} · ${c.messages.length} 条</span><span>${escapeHtml(
        formatDateStr(c.createdAt).slice(0, 10)
      )}</span></div>
      </button>`;
    })
    .join("");
}

function renderReader() {
  const conv = getActiveConversation();
  if (!conv) {
    els.readerTitle.textContent = "请导入对话文件或载入示例";
    els.readerMeta.textContent = "";
    els.messagesContainer.innerHTML = `<p style="color:#94a3b8;">点击上方「一键载入示例对话」，或拖拽 ChatGPT / Claude / DeepSeek 导出文件到页面。</p>`;
    return;
  }

  els.readerTitle.textContent = conv.title;
  els.readerMeta.innerHTML = `<span>来源：${escapeHtml(conv.source)}</span><span>模型：${escapeHtml(
    conv.model || conv.source
  )}</span><span>时间：${escapeHtml(formatDateStr(conv.createdAt))}</span><span>消息数：${
    conv.messages.length
  }</span>`;

  const allRawCodes = [];
  const cardsHtml = conv.messages
    .map((m) => {
      const rendered = renderMarkdownBlock(m.text, m.thinking);
      const baseOffset = allRawCodes.length;
      allRawCodes.push(...rendered.rawCodes);
      const htmlFixed = rendered.html.replace(
        /data-code-idx="(\d+)"/g,
        (_, n) => `data-global-code-idx="${baseOffset + Number(n)}"`
      );
      const cls = m.role === "user" ? "user" : "assistant";
      const label = m.role === "user" ? "🧑 用户提问" : `🤖 AI 回答`;
      return `<article class="msg-card ${cls}">
        <div class="msg-role"><span>${label}</span></div>
        <div class="msg-body">${htmlFixed}</div>
      </article>`;
    })
    .join("");

  els.messagesContainer.innerHTML = cardsHtml;
  els.messagesContainer.querySelectorAll(".copy-code-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-global-code-idx"));
      const code = allRawCodes[idx] || "";
      try {
        await navigator.clipboard.writeText(code);
        showToast("已复制代码块到剪贴板");
      } catch {
        showToast("复制失败，请手动选中复制");
      }
    });
  });
}

async function handleFiles(fileList) {
  let added = 0;
  for (const file of fileList) {
    try {
      const text = await file.text();
      let items = [];
      if (file.name.toLowerCase().endsWith(".json") || text.trim().startsWith("[") || text.trim().startsWith("{")) {
        try {
          items = parseJsonExport(text, file.name);
        } catch {
          items = parseTextConversation(text, file.name.replace(/\.[^.]+$/, ""));
        }
      } else {
        items = parseTextConversation(text, file.name.replace(/\.[^.]+$/, ""));
      }
      if (items.length) {
        state.conversations = [...items, ...state.conversations];
        added += items.length;
      }
    } catch {
      showToast(`文件 ${file.name} 解析失败`);
    }
  }
  if (added > 0) {
    state.activeId = state.conversations[0].id;
    applyFilter();
    showToast(`成功导入 ${added} 条对话（全程本地处理）`);
  } else {
    showToast("未识别到有效对话内容，请检查文件格式");
  }
}

// -------- Event Bindings --------

els.fileInput.addEventListener("change", (e) => {
  if (e.target.files?.length) handleFiles(e.target.files);
  e.target.value = "";
});

["dragenter", "dragover"].forEach((evt) => {
  els.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    els.dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((evt) => {
  els.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    els.dropzone.classList.remove("dragover");
  });
});

els.dropzone.addEventListener("drop", (e) => {
  if (e.dataTransfer?.files?.length) handleFiles(e.dataTransfer.files);
});

els.sampleBtn.addEventListener("click", () => {
  state.conversations = structuredClone(SAMPLE_CONVERSATIONS);
  state.activeId = state.conversations[0].id;
  applyFilter();
  showToast("已载入多平台示例对话");
});

els.searchInput.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  applyFilter();
});

els.filterPills.addEventListener("click", (e) => {
  const pill = e.target.closest(".pill");
  if (!pill) return;
  els.filterPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
  pill.classList.add("active");
  state.sourceFilter = pill.getAttribute("data-source") || "all";
  applyFilter();
});

els.convList.addEventListener("click", (e) => {
  const item = e.target.closest(".conv-item");
  if (!item) return;
  state.activeId = item.getAttribute("data-id");
  renderSidebar();
  renderReader();
});

els.exportMdBtn.addEventListener("click", () => {
  const conv = getActiveConversation();
  if (!conv) return showToast("没有可导出的对话");
  const md = conversationToObsidianMd(conv);
  downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), `${safeFileSlug(conv.title)}.md`);
  showToast("已导出 Obsidian Markdown");
});

els.exportHtmlBtn.addEventListener("click", () => {
  const conv = getActiveConversation();
  if (!conv) return showToast("没有可导出的对话");
  const htmlStr = conversationToStandaloneHtml(conv);
  downloadBlob(new Blob([htmlStr], { type: "text/html;charset=utf-8" }), `${safeFileSlug(conv.title)}.html`);
  showToast("已导出独立 HTML 网页");
});

els.exportPngBtn.addEventListener("click", () => {
  const conv = getActiveConversation();
  if (!conv) return showToast("没有可渲染的对话");
  const themeId = els.pngThemeSelect.value;
  const pro = isProActive();
  if (!pro && themeId !== "dark-prism") {
    requireProOrOpenModal();
    return;
  }
  const dataUrl = renderLongCardDataUrl(conv, themeId, !pro);
  state.lastRenderedPngUrl = dataUrl;
  state.lastRenderedFilename = `${safeFileSlug(conv.title)}.png`;
  els.pngPreviewImg.src = dataUrl;
  els.pngUpgradeTip.textContent = pro
    ? "Pro 授权已启用：当前为 2x 高清无水印长图"
    : "免费版提示：当前预览含工坊水印，解锁 Pro（39元）即可切换 4 套主题并导出无水印长图";
  els.pngPreviewModal.classList.add("open");
});

els.pngDownloadBtn.addEventListener("click", () => {
  if (!isProActive()) {
    els.pngPreviewModal.classList.remove("open");
    requireProOrOpenModal();
    return;
  }
  const a = document.createElement("a");
  a.href = state.lastRenderedPngUrl;
  a.download = state.lastRenderedFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast("正在下载 2x 高清无水印长图");
});

els.exportZipBtn.addEventListener("click", () => {
  if (!requireProOrOpenModal()) return;
  const targetList = state.filtered.length ? state.filtered : state.conversations;
  if (!targetList.length) return showToast("没有可打包的对话");
  const files = targetList.map((c, idx) => {
    const dateStr = formatDateStr(c.createdAt).slice(0, 10);
    const ym = dateStr.slice(0, 7) || "Archive";
    return {
      name: `${ym}/${dateStr}_${String(idx + 1).padStart(2, "0")}_${safeFileSlug(c.title)}.md`,
      content: conversationToObsidianMd(c),
    };
  });
  const blob = buildZipBlob(files);
  downloadBlob(blob, `ChatVault_Obsidian_${new Date().toISOString().slice(0, 10)}.zip`);
  showToast(`已打包导出 ${files.length} 篇 Obsidian 笔记 (.zip)`);
});

els.exportPdfBtn.addEventListener("click", () => {
  if (!requireProOrOpenModal()) return;
  if (!getActiveConversation()) return showToast("没有可打印的对话");
  window.print();
});

els.exportMergeBtn.addEventListener("click", () => {
  if (!requireProOrOpenModal()) return;
  if (!state.filtered.length) return showToast("当前筛选结果为空");
  const merged = [
    `# ChatVault 专题汇总（共 ${state.filtered.length} 条对话）`,
    "",
    ...state.filtered.map((c) => conversationToObsidianMd(c)),
  ].join("\n\n========================================\n\n");
  downloadBlob(new Blob([merged], { type: "text/markdown;charset=utf-8" }), `ChatVault_专题汇总_${Date.now()}.md`);
  showToast(`已合并 ${state.filtered.length} 条对话为一个专题 Markdown`);
});

// Modals
els.unlockBtn.addEventListener("click", () => els.proModal.classList.add("open"));
els.closeProModalBtn.addEventListener("click", () => els.proModal.classList.remove("open"));
els.pasteBtn.addEventListener("click", () => els.pasteModal.classList.add("open"));
els.closePasteModalBtn.addEventListener("click", () => els.pasteModal.classList.remove("open"));
els.closePngModalBtn.addEventListener("click", () => els.pngPreviewModal.classList.remove("open"));

els.pasteSubmitBtn.addEventListener("click", () => {
  const raw = els.pasteTextarea.value.trim();
  if (!raw) return showToast("请先粘贴内容");
  let items = [];
  if (raw.startsWith("[") || raw.startsWith("{")) {
    try {
      items = parseJsonExport(raw, "paste.json");
    } catch {
      items = parseTextConversation(raw, els.pasteTitleInput.value);
    }
  } else {
    items = parseTextConversation(raw, els.pasteTitleInput.value);
  }
  if (!items.length) return showToast("未能解析出对话，请检查文本格式");
  state.conversations = [...items, ...state.conversations];
  state.activeId = items[0].id;
  els.pasteTextarea.value = "";
  els.pasteTitleInput.value = "";
  els.pasteModal.classList.remove("open");
  applyFilter();
  showToast(`已导入 ${items.length} 条对话`);
});

els.copyKeyBtn.addEventListener("click", async () => {
  if (!state.license?.license_key) return;
  try {
    await navigator.clipboard.writeText(state.license.license_key);
    showToast("已复制你的专属激活码");
  } catch {
    showToast("复制失败，请手动选中复制");
  }
});

els.activateSubmitBtn.addEventListener("click", async () => {
  const code = els.licenseInput.value.trim();
  if (!code) {
    els.activateStatus.textContent = "请输入爱发电订单号或 YV- 激活码";
    els.activateStatus.className = "status-msg err";
    return;
  }

  els.activateSubmitBtn.disabled = true;
  els.activateStatus.textContent = "正在向授权中枢核验订单并签发凭证…";
  els.activateStatus.className = "status-msg";

  try {
    const resp = await fetch("/api/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        product: PRODUCT_ID,
        device_id: getDeviceId(),
      }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      const msgMap = {
        order_not_found_or_unpaid: "未查到已支付的爱发电订单，请核对订单号（刚付款可稍等 3 秒重试）。",
        invalid_license: "激活码无效，请检查是否输入有误。",
        device_limit_reached: "该授权已达到 3 台设备上限。",
        product_mismatch: "该授权不适用于当前产品。",
      };
      els.activateStatus.textContent = msgMap[data?.error] || `激活失败：${data?.error || resp.status}`;
      els.activateStatus.className = "status-msg err";
      return;
    }

    state.license = {
      license_key: data.license_key,
      token: data.token,
      product: data.product,
      tier: data.tier,
      bound_devices: data.bound_devices,
      max_devices: data.max_devices,
    };
    localStorage.setItem(STORAGE_LICENSE_KEY, JSON.stringify(state.license));
    refreshProUI();
    els.activateStatus.textContent = `激活成功！已签发永久激活码：${data.license_key}（请妥善保存）`;
    els.activateStatus.className = "status-msg ok";
    els.licenseInput.value = "";
    showToast("Pro 永久版激活成功！");
  } catch {
    els.activateStatus.textContent = "网络请求失败，请检查网络连接后重试。";
    els.activateStatus.className = "status-msg err";
  } finally {
    els.activateSubmitBtn.disabled = false;
  }
});

// Boot
state.conversations = structuredClone(SAMPLE_CONVERSATIONS);
state.activeId = state.conversations[0].id;
applyFilter();
restoreAndVerifyLicense();
