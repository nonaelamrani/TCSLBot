<<<<<<< HEAD
# TCSLBot
=======
# ⚽ TCSL Discord Football League Management Bot

A production-ready Discord bot for managing a soccer/football league, built with **Node.js**, **TypeScript**, **discord.js v14**, **Prisma ORM**, and **PostgreSQL** hosted on **Render**.

---

## 🚀 Technology Stack

- **Node.js & TypeScript**: Strongly-typed backend logic.
- **discord.js v14**: Slash commands, Autocomplete, Buttons, Select menus, Modals, Embeds.
- **Prisma ORM & PostgreSQL**: Production data persistence (Render PostgreSQL).
- **Render Web Service**: Ephemeral hosting environment with `npx prisma migrate deploy`.

---

## 🛠️ Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/nonaelamrani/TCSLBot.git
   cd TCSLBot
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and populate your secrets:
   ```bash
   cp .env.example .env
   ```
   - `DISCORD_TOKEN`: Your Discord Bot Token.
   - `CLIENT_ID`: Your Discord Bot Application ID.
   - `GUILD_ID`: Your Discord Server Guild ID.
   - `DATABASE_URL`: Local or remote PostgreSQL database connection string.

4. **Generate Prisma Client & Run Migrations**:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

5. **Start Development Server**:
   ```bash
   npm run dev
   ```

---

## 📦 Deployment to Render

### Render Setup Steps
1. Create a **Render PostgreSQL Database**. Copy the Internal Database URL.
2. Create a **Render Web Service** connected to your GitHub repository `nonaelamrani/TCSLBot`.
3. Set the build & start configurations:
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Pre-Deploy Command**: `npx prisma migrate deploy`
   - **Start Command**: `npm start`
4. Set Environment Variables in Render:
   - `DATABASE_URL` (From Render PostgreSQL)
   - `DISCORD_TOKEN`
   - `CLIENT_ID`
   - `GUILD_ID`
   - `NODE_ENV=production`

> ⚠️ **CRITICAL DEPLOYMENT SAFETY**: Production migrations run `npx prisma migrate deploy`. Never run `prisma migrate reset` in production!

---

## 📜 Commands Reference

### 🛡️ Teams
- `/team create [name] [role] [logo]` — Create a new team (Admin Only).
- `/team edit [team] [name] [role] [logo]` — Edit team details (Admin Only).
- `/team delete [team]` — Delete team safely with soft delete & checks (Admin Only).
- `/team info [team]` — View team details and player count.
- `/roster [team]` — View official PostgreSQL team roster.

### 👔 Management
- `/assign manager [player] [team]` — Assign team Manager (Admin Only).
- `/assign assistant [player] [team]` — Assign Assistant Manager (Manager/Admin).
- `/sack [player]` — Sack Manager (Admin) or Assistant Manager (Manager/Admin).
- `/manager role [role]` — Configure Manager Discord role (Admin Only).
- `/assistant role [role]` — Configure Assistant Manager Discord role (Admin Only).

### ⚽ Player Movement & Offers
- `/offer [player]` — Send transfer contract offer via DM with Accept/Reject buttons.
- `/release [player]` — Release player from team (Manager/Admin).
- `/demand` — Submit release demand with reason modal (Player).
- `/player info [player]` — Public profile, team, role, and transfer history.

### ⚔️ Matches & Postponements
- `/match create [team1] [team2] [time]` — Schedule a match with Unix timestamp (Admin/Staff).
- `/matches` — View upcoming scheduled matches.
- `/match info [match]` — Deep match details and postponement history.
- `/postponement request [match]` — Request postponement -> Staff review -> Opposing Manager DM counter-offer workflow (Up to 3 counters).

### 🔍 Admin & Audit
- `/logs channel [channel]` — Set audit logs Discord channel (Admin Only).
- `/audit [player/team]` — Query Case audit logs.
- `/admin backup` — Export safe logical JSON database backup (Admin Only).
>>>>>>> a346fe3 (feat: complete production implementation of TCSL Football League Management Bot)
