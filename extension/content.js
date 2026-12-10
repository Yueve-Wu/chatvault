(() => {
  function detectSource() {
    const h = location.hostname.toLowerCase();
    if (h.includes("chatgpt") || h.includes("openai")) return "ChatGPT";
    if (h.includes("claude")) return "Claude";
    if (h.includes("deepseek")) return "DeepSeek";
    if (h.includes("kimi") || h.includes("moonshot")) return "Kimi";
    if (h.includes("gemini")) return "Gemini";
    if (h.includes("doubao")) return "豆包";
    if (h.includes("tongyi")) return "通义千问";
    return "AI对话";
  }

  function cleanText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone.querySelectorAll("button, svg, style, script").forEach((n) => n.remove());
    return (clone.innerText || clone.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
  }

  function extractChatGPT() {
    const nodes = document.querySelectorAll("[data-message-author-role]");
    const messages = [];
    nodes.forEach((n) => {
      const r = n.getAttribute("data-message-author-role");
      if (r !== "user" && r !== "assistant") return;
      const text = cleanText(n);
      if (text) messages.push({ role: r, text });
    });
    return messages;
  }

  function extractClaude() {
    const messages = [];
    const blocks = document.querySelectorAll('[data-testid="user-message"], [data-testid="assistant-message"], .font-claude-message');
    if (blocks.length) {
      blocks.forEach((n) => {
        const isUser = n.getAttribute("data-testid") === "user-message";
        const text = cleanText(n);
        if (text) messages.push({ role: isUser ? "user" : "assistant", text });
      });
    }
    return messages;
  }

  function extractDeepSeek() {
    const messages = [];
    const msgNodes = document.querySelectorAll(".ds-message, [class*='message']");
    msgNodes.forEach((n) => {
      if (n.querySelector(".ds-message")) return;
      const cls = String(n.className || "").toLowerCase();
      const text = cleanText(n);
      if (!text || text.length < 2) return;
      const isUser = cls.includes("user") || cls.includes("human") || cls.includes("self");
      messages.push({ role: isUser ? "user" : "assistant", text });
    });
    return deduplicateSequential(messages);
  }

  function extractGemini() {
    const messages = [];
    const queries = document.querySelectorAll("user-query, .user-query-container, model-response, .model-response-text");
    queries.forEach((n) => {
      const tag = n.tagName.toLowerCase();
      const cls = String(n.className || "").toLowerCase();
      const isUser = tag === "user-query" || cls.includes("user-query");
      const text = cleanText(n);
      if (text) messages.push({ role: isUser ? "user" : "assistant", text });
    });
    return deduplicateSequential(messages);
  }

  function extractGeneric() {
    const messages = [];
    const selectors = [
      "[data-role='user'], [data-role='assistant']",
      "[class*='chat-message'], [class*='message-item'], [class*='msg-item']",
      "article, main section",
    ];
    for (const sel of selectors) {
      const nodes = document.querySelectorAll(sel);
      if (!nodes.length) continue;
      nodes.forEach((n, idx) => {
        const cls = String(n.className || "").toLowerCase() + " " + String(n.getAttribute("data-role") || "").toLowerCase();
        const text = cleanText(n);
        if (!text || text.length < 2) return;
        const isUser = cls.includes("user") || cls.includes("human") || cls.includes("right") || (!cls.includes("assistant") && !cls.includes("ai") && idx % 2 === 0);
        messages.push({ role: isUser ? "user" : "assistant", text });
      });
      if (messages.length >= 2) break;
    }
    return deduplicateSequential(messages);
  }

  function deduplicateSequential(list) {
    const out = [];
    for (const m of list) {
      const prev = out[out.length - 1];
      if (prev && prev.text === m.text) continue;
      out.push(m);
    }
    return out;
  }

  function extractConversation() {
    const source = detectSource();
    let messages = [];
    if (source === "ChatGPT") messages = extractChatGPT();
    else if (source === "Claude") messages = extractClaude();
    else if (source === "DeepSeek") messages = extractDeepSeek();
    else if (source === "Gemini") messages = extractGemini();

    if (!messages.length) {
      messages = extractGeneric();
    }

    const title = (document.title || `${source} 对话`).replace(/\s*[-|·]\s*(ChatGPT|Claude|DeepSeek|Kimi|Gemini|豆包).*$/i, "").trim() || `${source} 对话`;
    return {
      source,
      title,
      url: location.href,
      createdAt: new Date().toISOString(),
      messages,
    };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "EXTRACT_CHAT") {
      try {
        sendResponse({ ok: true, data: extractConversation() });
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
    }
    return true;
  });
})();
