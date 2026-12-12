# Discord Ticket / Support Bot

A ready-to-deploy support ticket bot. Post a panel, members click to open a private channel, staff claim/close, and a transcript is saved automatically.

**No coding required.** Configure via `.env` and `config.json`.

> RootBench **Lite** (free, MIT) — ticket & support panels with staff claim/close and saved transcripts.
>
> Not affiliated with or endorsed by Discord Inc.

## Upgrade to Pro

The Lite edition is the full working bot. Pro is the deploy-ready package and adds:

- Dockerfile + docker-compose for one-command container deploys
- Ready-made Railway (`railway.json`) and Render (`render.yaml`) deploy configs
- Bundled SQLite / Postgres storage module (`utils/db.js`)
- Step-by-step `QUICK-START.md` guide

**[Get Ticket / Support Bot Pro — $15](https://rootbench.gumroad.com/l/qqcakl)**

Browse the [full RootBench store](https://rootbench.gumroad.com/), grab every Pro bot in the [All-Access 6-Bot Bundle — $39](https://rootbench.gumroad.com/l/mtlwwp), or start with the free [Discord Server Starter Mini-Kit ($0+)](https://rootbench.gumroad.com/l/goaiae).

## Features

| Command / Action | What it does |
|------------------|--------------|
| `/ticket panel` | Post the "Open Ticket" panel in the current channel |
| **Open Ticket** button | Creates a private ticket channel for the member |
| `/ticket claim` or **Claim** | Staff claims the ticket |
| `/ticket close` or **Close** | Closes the ticket, saves transcript, deletes the channel |

- Staff role + ticket category configurable
- One open ticket per member
- Transcripts saved as `.txt` and/or `.html` in `transcripts/`

## Quick Start (15 minutes)

### 1. Create the Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** → **Create**.
2. **Bot** → **Add Bot** → **Reset Token** → copy the token.
3. Enable **Message Content Intent** (Bot tab → Privileged Gateway Intents) so transcripts can capture message text.
4. **OAuth2 → URL Generator**: scopes `bot` + `applications.commands`.
   Permissions: Manage Channels, Send Messages, Embed Links, Read Message History, View Channels, Attach Files, Manage Roles (for overwrites).
5. Invite the bot. Copy the **Client ID**.

**Invite link** (replace `YOUR_CLIENT_ID`):

```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=268823632&scope=bot%20applications.commands
```

Permissions integer: `268823632`

### 2. Configure

```bash
cp .env.example .env
cp config.example.json config.json
```

Edit `.env` with token + Client ID (+ optional `GUILD_ID`).

Edit `config.json`:
- `staffRoleId` — right-click your staff role → Copy Role ID
- `ticketCategoryId` — right-click a category → Copy ID (optional but recommended)

### 3. Install, deploy, start

```bash
npm install
npm run deploy
npm start
```

In a staff channel run `/ticket panel`, then click **Open Ticket** as a member.

## Hosting 24/7

Railway, Pterodactyl, or a VPS with `pm2 start index.js --name ticket-bot`. Keep `.env` and `config.json` off git. Back up the `transcripts/` folder.

## Config reference

### `.env`

| Variable | Required | Description |
|----------|----------|-------------|
| `DISCORD_TOKEN` | Yes | Bot token |
| `CLIENT_ID` | Yes | Application / Client ID |
| `GUILD_ID` | No | Instant slash-command deploy to one server |

### `config.json`

| Key | Description |
|-----|-------------|
| `staffRoleId` | Role that can claim/close and see tickets |
| `ticketCategoryId` | Category where ticket channels are created |
| `panelTitle` / `panelDescription` / `panelButtonLabel` | Panel copy |
| `ticketNamePrefix` | Channel name prefix (default `ticket`) |
| `embedColor` | Hex color |
| `messages.*` | Reply strings (`{channel}`, `{user}` placeholders) |
| `features.transcriptHtml` / `transcriptTxt` | Toggle transcript formats |

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Bot can't create channels | Grant **Manage Channels**; move bot role above staff role if needed |
| Transcripts empty | Enable **Message Content Intent** in the Developer Portal |
| Members see all tickets | Set `staffRoleId` and ensure `@everyone` cannot View Channel in the category |
| Commands missing | `npm run deploy` with `GUILD_ID` set |

## Scripts

| Script | What it does |
|--------|----------------|
| `npm start` | Run the bot |
| `npm run deploy` | Register slash commands |
| `npm run check` | Syntax-check |
| `npm test` | Unit tests (no Discord connection) |

## License

MIT — free to use, modify, and share. See `LICENSE`.
