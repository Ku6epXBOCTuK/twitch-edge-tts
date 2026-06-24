# Twitch TTS Reader

English | [Русский](README_ru.md)

Free TTS bot for Twitch that reads chat messages aloud using Microsoft Edge Text-to-Speech. Perfect for streamers who want to add chat voice-over to OBS without paid APIs.

## What it does

**Twitch TTS Reader** connects to Twitch chat, reads messages and voices them via Microsoft Edge TTS — free, no API keys, no limits. Sound plays directly in OBS through a browser source.

### Features

- **Free TTS** — Microsoft Edge TTS, no registration, no API keys
- **Russian voices** — male (Dmitry) and female (Svetlana)
- **Custom prefix** — activate voice with a command (e.g. `!!!`)
- **Message queue** — messages are voiced sequentially
- **Auto-cleanup** — old audio files are deleted automatically
- **Transparent page** — only a status indicator is visible in OBS
- **Anonymous connection** — no bot token required

## Quick install

```bash
git clone <repo-url>
cd salutespeech-tts
npm install
```

## Configuration

1. Copy the example config:

```bash
cp .env.sample .env
```

2. Edit `.env`:

```env
TWITCH_CHANNELS=your_channel,another_channel
TTS_PREFIX=!!!
TTS_VOICE=ru-RU-DmitryNeural
PORT=3000
```

### Config parameters

| Parameter         | Description                     | Default              |
| ----------------- | ------------------------------- | -------------------- |
| `TWITCH_CHANNELS` | Comma-separated Twitch channels | —                    |
| `TTS_PREFIX`      | Prefix to activate TTS          | `!!!`                |
| `TTS_VOICE`       | Voice for speech synthesis      | `ru-RU-DmitryNeural` |
| `PORT`            | HTTP server port                | `3000`               |

### Available voices

| Voice                  | Gender | Description          |
| ---------------------- | ------ | -------------------- |
| `ru-RU-DmitryNeural`   | Male   | Natural male voice   |
| `ru-RU-SvetlanaNeural` | Female | Natural female voice |

## Usage

```bash
node index.js
```

Server starts at `http://localhost:3000`. Open it in a browser — a green connection indicator appears in the top-left corner.

## OBS Setup

1. Add a **Browser Source**, URL: `http://localhost:3000`
2. Adjust volume in source settings (speaker icon)
3. Send `!!! hello` in chat — sound plays through OBS

## How it works

```txt
Twitch Chat → tmi.js → Edge TTS (WebSocket) → MP3 file → SSE → Browser → OBS
```

1. **tmi.js** connects to Twitch chat anonymously
2. On prefixed message, text is sent to **Microsoft Edge TTS**
3. TTS synthesizes an MP3 file via WebSocket
4. File is saved on the server
5. **SSE** (Server-Sent Events) notifies the client of new audio
6. Browser downloads and plays the MP3
7. **OBS** captures the page audio

## Geo-restrictions

Microsoft Edge TTS may be unavailable in some regions. If synthesis doesn't work:

- **Check access** to `speech.platform.bing.com` from your region
- **Use a VPN** with exit in Russia, CIS or Europe
- **Try a different voice** — some voices may be available in your region

## Tech stack

| Component | Technology                                                           | Purpose                               |
| --------- | -------------------------------------------------------------------- | ------------------------------------- |
| Twitch    | [tmi.js](https://github.com/tmijs/tmi.js)                            | Chat connection                       |
| TTS       | [edge-tts-universal](https://github.com/travisvn/edge-tts-universal) | Speech synthesis (Microsoft Edge TTS) |
| Server    | Node.js HTTP + SSE                                                   | Audio delivery and notifications      |
| Client    | HTML5 Audio API                                                      | MP3 playback                          |

## License

MIT

## Authors

- [Ku6epXBOCTuK](https://github.com/Ku6epXBOCTuK)
