# 🚀 TeamPulse

> **AI-powered Slack bot for workspace intelligence — 100% FREE to run**

[![CI](https://github.com/yourusername/teampulse/actions/workflows/ci.yml/badge.svg)](https://github.com/yourusername/teampulse/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-brightgreen)](https://nodejs.org)
[![Groq](https://img.shields.io/badge/AI-Groq%20Free%20Tier-orange)](https://console.groq.com)

---

## 💸 100% FREE Stack

| Component | Service | Cost |
|-----------|---------|------|
| AI/LLM | Groq API (LLaMA 3) | **$0 — free tier forever** |
| Database | SQLite (local file) | **$0 — no hosting needed** |
| Rate Limiting | In-memory Map | **$0 — no Redis** |
| Slack App | api.slack.com | **$0 — always free** |
| Hosting | Render free tier | **$0** |

No credit card. No AWS. No Postgres. No Redis. Just a Node.js process and a `.db` file.

---

## ✨ What It Does

TeamPulse is a Slack bot that makes your team communicate better:

- **`/tp-feedback @user <message>`** — Send anonymous feedback to a teammate. The bot DMs them without revealing who sent it.
- **`/recognize @user <message>`** — Publicly recognize someone's work. The AI polishes the message and posts it in the channel.
- **`/workload`** — Get an AI-generated summary of your Slack activity over the past 7 days.
- **`/schedule-1on1 @user`** — The AI suggests 3 meeting time slots and DMs the other person.
- **`/ask <question>`** — Ask about team norms and company policies (based on docs you upload via the dashboard).
- **@mention the bot** — Chat with it naturally in any channel. It remembers conversation context.
- **Web Dashboard** — View team stats, the recognition leaderboard, and upload policy documents.
- **App Home tab** — Each user sees their personal feedback and the latest recognitions.

---

## 🛠️ Tech Stack

- **Runtime:** Node.js 18+ with Express.js
- **Slack:** `@slack/bolt` SDK
- **AI:** Groq API via `groq-sdk` (LLaMA 3 8B/70B — free tier)
- **Database:** SQLite via `better-sqlite3` (no server, just a file)
- **Containerization:** Docker + docker-compose
- **CI/CD:** GitHub Actions
- **Code Quality:** ESLint + Prettier

---

## ⚡ Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/teampulse.git
cd teampulse
cp .env.example .env
npm install
```

### 2. Get Your FREE Groq API Key

1. Go to **[console.groq.com](https://console.groq.com)**
2. Sign up (no credit card needed)
3. Click **"API Keys"** in the left sidebar
4. Click **"Create API Key"**
5. Copy the key (starts with `gsk_`)
6. Paste it into `.env` as `GROQ_API_KEY`

That's it. You get 14,400 requests/day free. More than enough for a team bot.

### 3. Create Your FREE Slack App

#### Step 1: Create the App

1. Go to **[api.slack.com/apps](https://api.slack.com/apps)**
2. Click **"Create New App"**
3. Choose **"From scratch"**
4. Name it `TeamPulse` (or whatever you like)
5. Select your workspace
6. Click **"Create App"**

#### Step 2: Enable Socket Mode (easiest for local dev)

1. In the left sidebar, click **"Socket Mode"**
2. Toggle **"Enable Socket Mode"** ON
3. Give the token a name (e.g., `teampulse-socket`)
4. Click **"Generate"** — copy the `xapp-...` token
5. Paste it into `.env` as `SLACK_APP_TOKEN`

#### Step 3: Add Bot Token Scopes

1. In the left sidebar, click **"OAuth & Permissions"**
2. Scroll to **"Bot Token Scopes"** and add these:
   - `app_mentions:read` — see when users @mention the bot
   - `channels:history` — read messages (for workload tracking)
   - `channels:read` — get channel info
   - `chat:write` — post messages
   - `commands` — handle slash commands
   - `im:write` — send DMs (for feedback + 1:1 notifications)
   - `users:read` — get user info (display names)

#### Step 4: Enable Events

1. Click **"Event Subscriptions"** in the sidebar
2. Toggle **"Enable Events"** ON
3. For **Socket Mode**: no URL needed ✅
4. For **HTTP Mode**: set URL to `https://your-domain.com/slack/events`
5. Under **"Subscribe to bot events"**, add:
   - `app_home_opened`
   - `app_mention`
   - `message.channels`
   - `message.im`

#### Step 5: Register Slash Commands

Go to **"Slash Commands"** and create each one:

| Command | Description | Usage Hint |
|---------|-------------|------------|
| `/tp-feedback` | Send anonymous feedback | `@user Your feedback message` |
| `/recognize` | Publicly recognize someone | `@user What they did` |
| `/workload` | Get your workload summary | (no args) |
| `/schedule-1on1` | Schedule a 1:1 meeting | `@user` |
| `/ask` | Ask about team policies | `Your question here` |

For **Socket Mode**: Request URL can be anything (e.g., `https://example.com/slack/events`)
For **HTTP Mode**: Use your actual server URL

#### Step 6: Enable App Home

1. Click **"App Home"** in the sidebar
2. Toggle **"Home Tab"** ON
3. Check **"Allow users to send Slash commands and messages from the messages tab"**

#### Step 7: Install the App

1. Click **"OAuth & Permissions"** → **"Install to Workspace"**
2. Allow the permissions
3. Copy the **Bot User OAuth Token** (`xoxb-...`)
4. Paste into `.env` as `SLACK_BOT_TOKEN`

#### Step 8: Get the Signing Secret

1. Click **"Basic Information"**
2. Scroll to **"App Credentials"**
3. Copy the **Signing Secret**
4. Paste into `.env` as `SLACK_SIGNING_SECRET`

### 4. Start the Bot

```bash
# Development (hot reload)
npm run dev

# Or with Make
make dev
```

You should see:
```
⚡ Slack bot started in Socket Mode
🌐 Dashboard running at http://localhost:3000
🚀 TeamPulse is live!
```

Open your Slack workspace and type `/workload` in any channel!

---

## 📋 Available Commands

### `/tp-feedback @user <message>`
Send anonymous feedback. The bot DMs the recipient without revealing your identity.
```
/tp-feedback @alice You handled that client call really professionally!
/tp-feedback @bob The PR reviews have been super helpful lately.
```

### `/recognize @user <message>`
Publicly recognize someone's work. Posts in the current channel.
```
/recognize @charlie Stayed late to fix the production bug — saved the launch!
/recognize @diana Onboarded three new engineers this week flawlessly.
```

### `/workload`
Get an AI summary of your Slack activity over the past 7 days. Only visible to you.
```
/workload
```

### `/schedule-1on1 @user`
The AI suggests 3 meeting times and DMs the other person. They reply to you directly.
```
/schedule-1on1 @manager
/schedule-1on1 @new-hire
```

### `/ask <question>`
Ask about team norms and company policies. Upload docs via the dashboard for better answers.
```
/ask What is our remote work policy?
/ask How do I request time off?
/ask What's the process for expense reimbursement?
```

### Mention the bot
Just @mention it in any channel for a natural conversation.
```
@TeamPulse what commands do you support?
@TeamPulse can you summarize what feedback is about?
```

---

## 🌐 Dashboard

The web dashboard is available at `http://localhost:3000` (or your deployed URL).

**Features:**
- Total feedback, recognitions, commands, and active users at a glance
- Command usage breakdown (last 7 days)
- Recognition leaderboard (last 30 days)
- Document upload for `/ask` context (password-protected)

**Screenshot placeholder:**
```
┌─────────────────────────────────────────────────┐
│  TeamPulse                         [100% FREE]   │
├──────────┬──────────┬──────────┬────────────────┤
│ Feedback │Recognize │ Commands │  Active Users  │
│    42    │    18    │   203    │      9         │
├──────────┴──────────┴──────────┴────────────────┤
│ Command Usage (7d)  │  Recognition Leaderboard   │
│ /recognize  ██ 45   │  🥇 @alice  12 🏆          │
│ /workload   █ 38    │  🥈 @bob    8  🏆          │
│ /tp-feedback █ 32    │  🥉 @carol  5  🏆          │
└─────────────────────┴───────────────────────────┘
```

---

## 🗄️ Database

TeamPulse uses SQLite — a file-based database that auto-creates on first run. No setup, no hosting, no migrations.

**Location:** `./data/teampulse.db` (configured via `DB_PATH` env var)

**Tables:**
- `feedback` — anonymous feedback messages
- `recognitions` — public recognitions
- `one_on_ones` — scheduled 1:1 meeting requests
- `documents` — uploaded policy docs for `/ask`
- `command_logs` — command usage for analytics
- `activity_cache` — message counts for workload summaries

The schema runs automatically on startup via `src/db/setup.js`.

To reset the DB: just delete the `.db` file and restart.

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Or with Make
make test
```

Tests use an in-memory SQLite database so nothing hits disk. Groq API is mocked.

---

## 🐳 Docker

```bash
# Build and start
make docker-up

# Or manually
docker-compose up -d

# Stop
make docker-down

# Rebuild after code changes
make docker-build
```

The SQLite database file is stored in a Docker volume (`teampulse_data`) so it persists across restarts.

---

## ☁️ Deploy to Render (FREE)

[Render](https://render.com) has a free tier that's perfect for a Slack bot.

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/yourusername/teampulse.git
git push -u origin main
```

### Step 2: Create a Render Web Service

1. Go to **[render.com](https://render.com)** and sign up (free)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repo
4. Configure:
   - **Name:** `teampulse`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/server.js`
   - **Instance Type:** `Free`

### Step 3: Add Environment Variables

In Render's dashboard, go to **"Environment"** and add:
```
SLACK_BOT_TOKEN=xoxb-your-token
SLACK_SIGNING_SECRET=your-secret
SLACK_APP_TOKEN=xapp-your-token     (if using Socket Mode)
GROQ_API_KEY=gsk_your-key
NODE_ENV=production
DASHBOARD_PASSWORD=your-secure-password
DB_PATH=/tmp/teampulse.db
```

### Step 4: Set DB path to /tmp (free tier — no disk needed)

Render's free tier **does not support persistent disks** (paid feature). Use `/tmp` instead — it's always available for free. Data resets on redeploy, which is fine for a demo/small team bot.

Add this to your environment variables:
```
DB_PATH=/tmp/teampulse.db
```

> 💡 **Want data to survive redeploys?** Use [Turso](https://turso.tech) (free SQLite-compatible cloud DB, 500 DB free tier) or upgrade Render to Starter ($7/mo) for a persistent disk.

### Step 5: Update Slack App URLs (HTTP Mode only)

If **not** using Socket Mode, update your Slack app's event URL and slash command URLs to:
```
https://your-render-url.onrender.com/slack/events
```

### Step 6: Deploy

Render deploys automatically on every push to `main`. Done! 🎉

> **Note:** Render's free tier spins down after 15 minutes of inactivity. The first request after spin-down takes ~30 seconds. For a team bot, this is usually fine. Upgrade to paid ($7/mo) if you need instant response times.

---

## 📁 Project Structure

```
teampulse/
├── src/
│   ├── app.js              # Slack Bolt app setup + event/command routing
│   ├── server.js           # Express server + startup logic
│   ├── config/
│   │   ├── index.js        # Env config with validation
│   │   └── database.js     # SQLite connection management
│   ├── commands/
│   │   ├── feedback.js     # /tp-feedback handler
│   │   ├── recognize.js    # /recognize handler
│   │   ├── workload.js     # /workload handler
│   │   ├── schedule.js     # /schedule-1on1 handler
│   │   └── ask.js          # /ask handler
│   ├── events/
│   │   ├── message.js      # @mention conversation handler
│   │   └── appHome.js      # App Home tab renderer
│   ├── ai/
│   │   ├── groq.js         # Groq API client wrapper
│   │   ├── prompts.js      # All prompt templates
│   │   └── context.js      # In-memory conversation history
│   ├── db/
│   │   ├── schema.sql      # Table definitions
│   │   ├── setup.js        # Auto-runs schema on startup
│   │   └── queries.js      # All database operations
│   ├── middleware/
│   │   ├── rateLimiter.js  # In-memory rate limiting (no Redis)
│   │   └── errorHandler.js # Consistent error handling
│   ├── dashboard/
│   │   ├── routes.js       # Dashboard API + HTML routes
│   │   └── views/
│   │       └── index.html  # Dashboard UI
│   └── utils/
│       ├── logger.js       # Winston logger
│       └── helpers.js      # Utility functions
├── tests/
│   ├── commands.test.js    # Command handler tests
│   ├── ai.test.js          # AI module tests
│   └── db.test.js          # Database query tests
├── .env.example
├── .gitignore
├── .eslintrc.js
├── .prettierrc
├── Dockerfile              # Multi-stage, non-root production image
├── docker-compose.yml
├── .github/workflows/ci.yml
├── package.json
├── Makefile
└── README.md
```

---

## 🔧 Configuration Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SLACK_BOT_TOKEN` | ✅ | — | Bot User OAuth Token (`xoxb-...`) |
| `SLACK_SIGNING_SECRET` | ✅ | — | App signing secret |
| `SLACK_APP_TOKEN` | ❌ | — | Socket Mode token (`xapp-...`) |
| `GROQ_API_KEY` | ✅ | — | Groq API key (`gsk_...`) |
| `GROQ_MODEL` | ❌ | `llama3-8b-8192` | Switch to `llama3-70b-8192` for smarter responses |
| `PORT` | ❌ | `3000` | HTTP port |
| `NODE_ENV` | ❌ | `development` | `production` or `development` |
| `DB_PATH` | ❌ | `./data/teampulse.db` | SQLite file path. Use `/tmp/teampulse.db` on Render free tier |
| `DASHBOARD_PASSWORD` | ❌ | `changeme123` | Admin password for doc uploads |
| `RATE_LIMIT_MAX` | ❌ | `10` | Max commands per user per minute |
| `RATE_LIMIT_WINDOW_MS` | ❌ | `60000` | Rate limit window in ms |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Run tests: `make test`
5. Run lint: `make lint`
6. Submit a PR

---

## 📄 License

MIT — see [LICENSE](LICENSE) file.

---

*Built with ❤️ using Groq's blazing-fast free LLaMA API and the world's most underrated database, SQLite.*
