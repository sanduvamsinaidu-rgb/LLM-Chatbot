import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;

const BASE_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
  /\/$/,
  ""
);
const rawKey = (process.env.OPENAI_API_KEY || "").trim();
const isPlaceholder =
  !rawKey ||
  /^sk-your-key-here$/i.test(rawKey) ||
  /^replace-me$/i.test(rawKey);
const API_KEY = isPlaceholder ? "" : rawKey;
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  const { messages } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Send a non-empty messages array." });
  }

  if (!API_KEY) {
    return res.status(503).json({
      error:
        "Set a real OPENAI_API_KEY in llm_chatbot/.env (not the placeholder), or use local Ollama: uncomment the three lines in .env.example, copy to .env, start Ollama.",
    });
  }

  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg =
        data.error?.message ||
        data.message ||
        `Upstream error (${response.status})`;
      return res.status(response.status >= 500 ? 502 : response.status).json({
        error: msg,
      });
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      return res.status(502).json({ error: "Unexpected response from model." });
    }

    return res.json({ reply: text });
  } catch (err) {
    console.error(err);
    return res.status(502).json({
      error: "Could not reach the model API. Check OPENAI_BASE_URL and your network.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Chat UI: http://localhost:${PORT}`);
});
