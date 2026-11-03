# Sell A Random Idea — Deployment Guide

## 🚀 Deploy to Railway (Recommended)

### Option 1: Railway CLI (Fastest)

1. Install Railway CLI:
```bash
npm install -g @railway/cli
```

2. Login:
```bash
railway login
```

3. Initialize project:
```bash
cd "C:\Users\Ritik\Desktop\Code\LPS\Sell A Random Idea"
railway init
```

4. Create a new project or connect existing:
```bash
railway up
```

That's it! Railway will automatically detect your Node.js app and deploy it.

### Option 2: Railway Dashboard

1. Go to [railway.app](https://railway.app)
2. Sign up/Login
3. Click "New Project" → "Deploy from GitHub repo"
4. Connect your GitHub repo
5. Railway will auto-detect and deploy

## 🔧 Environment Variables

Railway auto-sets `PORT`. No extra config needed.

## 📋 What Gets Deployed

- ✅ Node.js server (Express)
- ✅ Frontend (HTML/CSS/JS)
- ✅ SQLite database (sql.js)
- ✅ All API endpoints

## ⚠️ Important Notes

- **Database**: SQLite file is stored in the container. Data persists during container lifetime but may reset on redeploy.
- **For production use**: Consider migrating to PostgreSQL via Railway's database add-on.
- **Custom domain**: Add in Railway dashboard → Settings → Domains.

## 🧪 Test Locally Before Deploy

```bash
npm install
npm start
```
Then open http://localhost:3000

## 🛠 Troubleshooting

### Server not starting on Railway
- Check logs: `railway logs`
- Ensure `backend/server.js` is the entry point

### Database not working
- sql.js uses WASM, which is supported by Railway
- First load may be slightly slower

### Port issues
- Railway sets `PORT` automatically — don't hardcode it
- Already handled in `server.js`
