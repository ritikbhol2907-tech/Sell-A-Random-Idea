# Sell A Random Idea — Deployment Guide

## 🚀 Deploy to Fly.io (Recommended - FREE)

Fly.io offers a **generous free tier** with persistent storage — perfect for this app.

### Step 1: Install Fly CLI
Already installed! If not:
```bash
npm install -g flyctl
```

### Step 2: Login to Fly.io
```bash
fly auth login
```
This will open your browser to authenticate.

### Step 3: Initialize the App
```bash
cd "C:\Users\Ritik\Desktop\Code\LPS\Sell A Random Idea"
fly launch
```
- Select "No, I'll attach this to an existing app" → press Enter
- Select your workspace
- Choose region: `sea` (Singapore) or `hkg` (Hong Kong) for India

### Step 4: Create Persistent Disk
```bash
fly volumes create data --size 1
```

### Step 5: Deploy
```bash
fly deploy
```

### Done! 🎉
Your site will be live at: `https://sell-a-random-idea.fly.dev`

---

## 📊 Fly.io Free Tier (What You Get)

| Resource | Free Allowance |
|----------|---------------|
| VMs | 3 shared-cpu-1x (256MB RAM each) |
| Storage | 3GB persistent disk |
| Bandwidth | 160GB outbound/month |
| Domains | 3 shared dynamic domains |

This app uses ~256MB RAM and ~50MB disk. Well within free limits.

---

## 🧪 Test Locally Before Deploy

```bash
npm install
npm start
```
Then open http://localhost:3000

---

## 🔧 Troubleshooting

### App won't start
```bash
fly logs
```

### Check disk mount
```bash
fly status
```

### Re-deploy after changes
```bash
fly deploy
```

### Custom domain (optional)
```bash
fly certs add yourdomain.com
```
