const API_BASE = "https://yueve-tools.pages.dev";
const PRODUCT_ID = "CHATVAULT";
const STORAGE_LIC_KEY = "chatvault_ext_license_v1";
const STORAGE_DEV_KEY = "chatvault_ext_device_v1";

let currentChat = null;
let currentLicense = null;

const els = {
  proTag: document.getElementById("proTag"),
  sourceBadge: document.getElementById("sourceBadge"),
  msgCount: document.getElementById("msgCount"),
  convTitle: document.getElementById("convTitle"),
  exportMdBtn: document.getElementById("exportMdBtn"),
  copyMdBtn: document.getElementById("copyMdBtn"),
  exportHtmlBtn: document.getElementById("exportHtmlBtn"),
  printBtn: document.getElementById("printBtn"),
  openWebBtn: document.getElementById("openWebBtn"),
  codeInput: document.getElementById("codeInput"),
  activateBtn: document.getElementById("activateBtn"),
  statusText: document.getElementById("statusText"),
};

function setStatus(msg, cls = "") {
  els.statusText.textContent = msg;
  els.statusText.className = `status ${cls}`.trim();
}

async function getDeviceId() {
  const res = await chrome.storage.local.get(STORAGE_DEV_KEY);
  if (res[STORAGE_DEV_KEY]) return res[STORAGE_DEV_KEY];
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const id = "ext-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  await chrome.storage.local.set({ [STORAGE_DEV_KEY]: id });
  return id;
}

function isPro() {
  return Boolean(currentLicense?.license_key && currentLicense?.token);
}

function refreshProUI() {
  if (isPro()) {
    els.proTag.textContent = "Pro 已激活";
    els.proTag.classList.add("pro");
    setStatus(`已激活：${currentLicense.license_key}`, "ok");
  } else {
    els.proTag.textContent = "免费版";
    els.proTag.classList.remove("pro");
  }
}

async function loadLicense() {
  const res = await chrome.storage.local.get(STORAGE_LIC_KEY);
  currentLicense = res[STORAGE_LIC_KEY] || null;
  refreshProUI();
  if (currentLicense?.license_key) {
    try {
      const devId = await getDeviceId();
      const resp = await fetch(`${API_BASE}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          license_key: currentLicense.license_key,
          product: PRODUCT_ID,
          device_id: devId,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (!data?.valid) {
          await chrome.storage.local.remove(STORAGE_LIC_KEY);
          currentLicense = null;
          refreshProUI();
        }
      }
    } catch {
      // Keep cached offline token
    }
  }
}

function safeSlug(title) {
  return String(title || "chatvault-export").replace(/[\\/:*?"<>|\r\n]+/g, "_").slice(0, 56) || "chatvault-export";
}

function toObsidianMd(chat) {
  const dateOnly = String(chat.createdAt || "").slice(0, 10);
  const fm = [
    "---",
    `title: "${String(chat.title).replace(/"/g, '\\"')}"`,
    `source: ${chat.source}`,
    `url: "${String(chat.url || "").replace(/"/g, '\\"')}"`,
    `created: ${dateOnly}`,
    `tags: [ai-chat, ${String(chat.source).toLowerCase()}]`,
    "---",
    "",
    `# ${chat.title}`,
    "",
  ].join("\n");

  const body = chat.messages
    .map((m) => `## ${m.role === "user" ? "🧑 用户提问" : "🤖 AI 回答"}\n\n${m.text}`)
    .join("\n\n---\n\n");
  return fm + body + "\n";
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function toStandaloneHtml(chat) {
  const cards = chat.messages
    .map(
      (m) =>
        `<div class="card ${m.role}"><div class="role">${
          m.role === "user" ? "用户提问" : "AI 回答"
        }</div><pre class="txt">${esc(m.text)}</pre></div>`
    )
    .join("");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" /><title>${esc(
    chat.title
  )}</title><style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:30px 18px}.wrap{max-width:860px;margin:0 auto}h1{font-size:21px;margin:0 0 6px}.meta{font-size:12px;color:#94a3b8;margin-bottom:18px}.card{border:1px solid #334155;border-radius:12px;padding:14px 16px;margin-bottom:12px;background:#1e293b}.card.user{background:#12233b;border-color:#0284c7}.role{font-size:12px;font-weight:700;margin-bottom:8px;color:#fbbf24}.card.user .role{color:#38bdf8}.txt{margin:0;white-space:pre-wrap;font-family:inherit;line-height:1.68;font-size:14px}@media print{body{background:#fff;color:#111}.card{background:#fff;border-color:#cbd5e1}.role{color:#0369a1}}</style></head><body><div class="wrap"><h1>${esc(
    chat.title
  )}</h1><div class="meta">${esc(chat.source)} · ${esc(chat.createdAt.slice(0, 10))} · ChatVault Pro</div>${cards}</div></body></html>`;
}

function downloadText(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  chrome.downloads.download({ url, filename, saveAs: true });
}

async function initPageExtract() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      els.convTitle.textContent = "未检测到当前标签页";
      return;
    }
    const resp = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_CHAT" });
    if (resp?.ok && resp.data?.messages?.length) {
      currentChat = resp.data;
      els.sourceBadge.textContent = currentChat.source;
      els.msgCount.textContent = `${currentChat.messages.length} 条消息`;
      els.convTitle.textContent = currentChat.title;
    } else {
      els.sourceBadge.textContent = "未识别对话";
      els.convTitle.textContent = "请在 ChatGPT / Claude / DeepSeek / Kimi / Gemini / 豆包对话页打开";
    }
  } catch {
    els.sourceBadge.textContent = "提示";
    els.convTitle.textContent = "当前页面暂不支持直连抓取，可前往网页工作台导入导出文件";
  }
}

els.exportMdBtn.addEventListener("click", () => {
  if (!currentChat?.messages?.length) return setStatus("当前页未提取到对话内容", "err");
  downloadText(toObsidianMd(currentChat), `${safeSlug(currentChat.title)}.md`, "text/markdown;charset=utf-8");
  setStatus("已生成 Obsidian Markdown 下载", "ok");
});

els.copyMdBtn.addEventListener("click", async () => {
  if (!currentChat?.messages?.length) return setStatus("当前页未提取到对话内容", "err");
  await navigator.clipboard.writeText(toObsidianMd(currentChat));
  setStatus("已复制 Markdown 到剪贴板", "ok");
});

els.exportHtmlBtn.addEventListener("click", () => {
  if (!isPro()) return setStatus("独立精美 HTML 属于 Pro 功能，请先下方输入订单号激活", "err");
  if (!currentChat?.messages?.length) return setStatus("当前页未提取到对话内容", "err");
  downloadText(toStandaloneHtml(currentChat), `${safeSlug(currentChat.title)}.html`, "text/html;charset=utf-8");
  setStatus("已导出精美独立网页", "ok");
});

els.printBtn.addEventListener("click", () => {
  if (!isPro()) return setStatus("排版打印视图属于 Pro 功能，请先下方输入订单号激活", "err");
  if (!currentChat?.messages?.length) return setStatus("当前页未提取到对话内容", "err");
  const htmlStr = toStandaloneHtml(currentChat).replace("</body>", "<script>setTimeout(()=>window.print(),300);<\/script></body>");
  const url = URL.createObjectURL(new Blob([htmlStr], { type: "text/html;charset=utf-8" }));
  chrome.tabs.create({ url });
});

els.openWebBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: API_BASE });
});

els.activateBtn.addEventListener("click", async () => {
  const code = els.codeInput.value.trim();
  if (!code) return setStatus("请输入爱发电订单号或 YV- 激活码", "err");
  els.activateBtn.disabled = true;
  setStatus("正在核验订单并签发授权…");
  try {
    const devId = await getDeviceId();
    const resp = await fetch(`${API_BASE}/api/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, product: PRODUCT_ID, device_id: devId }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      setStatus(`激活失败：${data?.error || resp.status}`, "err");
      return;
    }
    currentLicense = {
      license_key: data.license_key,
      token: data.token,
      product: data.product,
    };
    await chrome.storage.local.set({ [STORAGE_LIC_KEY]: currentLicense });
    els.codeInput.value = "";
    refreshProUI();
  } catch {
    setStatus("网络请求失败，请检查网络连接", "err");
  } finally {
    els.activateBtn.disabled = false;
  }
});

loadLicense();
initPageExtract();
