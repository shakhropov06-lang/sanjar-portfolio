# Sharopov Sanjar — Portfolio

Personal portfolio website built with **Next.js 16**, **TypeScript**, and **Tailwind CSS v4**.

🌐 **Live:** [vercel-link-here](#)  
📁 **GitHub:** [github.com/shakhropov06-lang](https://github.com/shakhropov06-lang)

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Animations:** CSS keyframes + Intersection Observer
- **Contact form:** Telegram Bot API
- **Deploy:** Vercel

## Sections

1. Hero — intro, stats, CTA buttons
2. About — personal info, skills overview
3. Skills — progress bars by category
4. Projects — 3 featured projects + GitHub link
5. Education — IT Academy + languages
6. Contact — cards + form (Telegram bot)
7. Footer

---

## Getting Started

```bash
# Install dependencies
npm install

# Copy env file and fill in your values
cp .env.example .env.local

# Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Description |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather |
| `TELEGRAM_CHAT_ID` | Your Telegram user/chat ID |

### How to get Telegram credentials

1. Open [@BotFather](https://t.me/BotFather) → `/newbot` → copy the token
2. Send any message to your new bot
3. Open: `https://api.telegram.org/bot<TOKEN>/getUpdates`
4. Find `"chat":{"id": YOUR_CHAT_ID}` in the response

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add env variables in Vercel dashboard:
# Settings → Environment Variables → add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID
```

## Customization

To update your personal info, edit these files:

- **Personal links/contacts** → `components/Contact.tsx`
- **Project details** → `components/Projects.tsx`  
- **Skills/levels** → `components/Skills.tsx`
- **Profile photo** → replace avatar in `components/About.tsx` with `<Image>` tag
- **SEO meta** → `app/layout.tsx`
