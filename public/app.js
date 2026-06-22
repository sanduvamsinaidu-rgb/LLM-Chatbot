const messagesEl = document.getElementById("messages");
const form = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send");

/** @type {{ role: 'system' | 'user' | 'assistant', content: string }[]} */
const history = [{
    role: "system",
    content: "You are a helpful, concise assistant. Answer clearly. If the user asks something you cannot do, say so briefly.",
}, ];

function appendBubble(role, text, className = "") {
    const div = document.createElement("div");
    div.className = `msg ${role}${className ? ` ${className}` : ""}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

function setLoading(loading) {
  sendBtn.disabled = loading;
  input.disabled = loading;
}

function autoGrow() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
}

input.addEventListener("input", autoGrow);

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  autoGrow();
  appendBubble("user", text);
  history.push({ role: "user", content: text });

  const thinking = appendBubble("assistant", "Thinking…", "typing");

  setLoading(true);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json().catch(() => ({}));

    thinking.remove();

    if (!res.ok) {
      history.pop();
      appendBubble("assistant", data.error || "Request failed.", "error");
      return;
    }

    const reply = data.reply || "";
    history.push({ role: "assistant", content: reply });
    appendBubble("assistant", reply);
  } catch {
    thinking.remove();
    history.pop();
    appendBubble("assistant", "Network error. Is the server running?", "error");
  } finally {
    setLoading(false);
    input.focus();
  }
});

appendBubble(
  "assistant",
  "Hello! I'm your assistant. How can I help you today?"
);