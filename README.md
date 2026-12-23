# ChartMate

**Your to-dos as a map, with an AI model that runs on your own computer.**

Tasks live as cards in a 3D or 2D space, grouped by topic and linked to each other. Runs as a native macOS app or in the browser. No account, no cloud, no API key. Türkçe and English.

**[▶ Try it in your browser](https://ygtknglc.github.io/chartmate/)** (best on a computer screen; the local AI, quick note and reminders need the macOS app)

## ✨ Local AI: turn a short title into a plan

Write a few words about a card, and a Qwen model running on your Mac writes the description and suggests sub-tasks. Tick the ones you want and they become cards on your map.

![The local AI writing a description and suggesting sub-tasks](docs/ai.png)

- **Private:** the model runs through [Ollama](https://ollama.com) on your computer, so your tasks are not sent anywhere
- **Free:** no subscription and no API key
- **You stay in control:** nothing is added until you pick it
- **Optional:** the model is a separate download of about 4 GB ([setup](#set-up-the-local-ai)); the rest of the app works without it

## The map

![The demo board in 3D](docs/screenshot.png)

| Today | Quick add | Timeline |
| --- | --- | --- |
| ![Today list](docs/today.png) | ![Quick add in one line](docs/quickadd.png) | ![Timeline](docs/timeline.png) |

## Features

- **Map view** in 3D or 2D, with categories, sub-tasks, links between cards and a radar mini map
- **Local AI**: card descriptions and sub-task suggestions
- **Today** list: overdue, due today and high priority
- **Quick add** in one line: `School: report tomorrow !`
- **Dates and repeats** (daily, weekly, monthly) from the right-click menu
- **Focus** timer, **timeline** and **weekly summary**
- **Multiple boards** and starter templates
- **Import and export**: JSON backup, Markdown (Obsidian Tasks format), PNG picture of the map
- **macOS extras**: quick note from any app with `⌥⇧Space`, reminders on due dates

## Install the macOS app

Needs macOS 14+ on Apple silicon, [Node.js](https://nodejs.org) 18+ and the Xcode command line tools (`xcode-select --install`).

```bash
npm ci
./build-mac-app.sh
```

Then move `ChartMate.app` to your Applications folder. The app is built and signed on your own Mac; no prebuilt download is provided.

## Run in the browser

```bash
npm ci
npm run dev
```

The global quick note and reminders are only in the macOS app.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `n` | Quick add |
| `/` or `⌘K` | Search |
| `r` | Reset the view |
| `⌘Z` | Undo |
| `⌘D` | Duplicate the selected card |
| `Delete` | Delete the selected card |
| `Esc` | Close or clear selection |
| `⌥⇧Space` | Quick note from anywhere (macOS app) |

## Set up the local AI

Install [Ollama](https://ollama.com) and download the model (about 4 GB):

```bash
brew install ollama
ollama pull qwen3.5:4b
```

The macOS app starts Ollama when needed. In the browser, run `ollama serve` yourself and use `npm run dev` (a hosted web page cannot reach it).

The model cannot guess what a short card title means, so add one sentence about it. Nothing is added until you pick it, and suggestions can be wrong. Expect it to be slow on 8 GB Macs.

## Your data

Boards are stored locally (in the app's WebKit storage, or your browser's local storage). There is no sync. Use **Export all boards** from the `⋯` menu to make backups.

## License

[MIT](LICENSE)
