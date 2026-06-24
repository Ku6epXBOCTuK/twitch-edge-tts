import { randomUUID } from "crypto";
import { config } from "dotenv";
import { existsSync } from "fs";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "fs/promises";
import { createServer } from "http";
import { dirname, join } from "path";
import tmi from "tmi.js";
import { fileURLToPath } from "url";
import { Communicate } from "edge-tts-universal";

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || 3000;
const TTS_VOICE = process.env.TTS_VOICE || "ru-RU-DmitryNeural";
const TTS_PREFIX = process.env.TTS_PREFIX || "";
const CHANNELS = (process.env.TWITCH_CHANNELS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const AUDIO_DIR = join(__dirname, "audio");
if (!existsSync(AUDIO_DIR)) {
  await mkdir(AUDIO_DIR, { recursive: true });
}

async function textToSpeech(text) {
  console.log(`[TTS] Synthesizing: "${text}" (voice: ${TTS_VOICE})`);
  const communicate = new Communicate(text, { voice: TTS_VOICE });
  const chunks = [];
  for await (const chunk of communicate.stream()) {
    if (chunk.type === "audio" && chunk.data) {
      chunks.push(chunk.data);
    }
  }
  const filename = `${randomUUID()}.mp3`;
  const filepath = join(AUDIO_DIR, filename);
  await writeFile(filepath, Buffer.concat(chunks));
  console.log(`[TTS] Saved: ${filename}`);
  return filename;
}

async function cleanupOldFiles() {
  const files = await readdir(AUDIO_DIR);
  const now = Date.now();
  for (const file of files) {
    const filepath = join(AUDIO_DIR, file);
    const s = await stat(filepath);
    if (now - s.mtimeMs > 30 * 60 * 1000) {
      await unlink(filepath);
    }
  }
}

const sseClients = new Set();

function sendSSE(event, data) {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    res.write(message);
  }
}

const messageQueue = [];
let processing = false;

async function processQueue() {
  if (processing) return;
  processing = true;

  await cleanupOldFiles();

  while (messageQueue.length > 0) {
    const text = messageQueue.shift();
    try {
      const filename = await textToSpeech(text);
      sendSSE("new-audio", { file: filename });
    } catch (err) {
      console.error("[TTS] Error:", err);
    }
  }

  processing = false;
}

const httpServer = createServer(async (req, res) => {
  if (req.url === "/") {
    try {
      const html = await readFile(join(__dirname, "public", "index.html"), "utf-8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
    } catch {
      res.writeHead(500);
      res.end("index.html not found");
    }
    return;
  }

  if (req.url === "/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(":\n\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }

  if (req.url.startsWith("/audio/")) {
    const filename = req.url.split("/audio/")[1];
    const filepath = join(AUDIO_DIR, filename);
    try {
      const data = await readFile(filepath);
      res.writeHead(200, { "Content-Type": "audio/mpeg" });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("Not found");
    }
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

httpServer.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

const client = new tmi.Client({
  channels: CHANNELS,
});

client.connect().catch(console.error);

client.on("connected", () => {
  console.log(`Connected to channels: ${CHANNELS.join(", ")}`);
});

client.on("message", (channel, tags, message, self) => {
  if (self) return;

  const text = TTS_PREFIX ? message.slice(TTS_PREFIX.length).trim() : message.trim();
  if (TTS_PREFIX && !message.startsWith(TTS_PREFIX)) return;
  if (!text) return;

  console.log(`[${channel}] ${tags["display-name"]}: ${text}`);
  messageQueue.push(text);
  processQueue();
});
