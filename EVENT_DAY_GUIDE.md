# 🎤 Sell A Random Idea — Event Day Guide

---

## 🚀 STARTUP (Before Event)

1. Open CMD in this folder:
```
C:\Users\Ritik\Desktop\Code\LPS\Sell A Random Idea
```

2. Run the server:
```
node backend/server.js
```

3. Wait for: "Server running at: http://localhost:3000"

4. Open in browser: **http://localhost:3000**

5. Find your IP (to share with judges):
```
ipconfig
```
→ Note the **IPv4 Address** under Wi-Fi (looks like `192.168.1.XXX`)

---

## 👨‍⚖️ JUDGES — How to Score

**Give each judge this info:**

```
🔗 Judges Portal: http://YOUR_IP:3000
   (e.g., http://192.168.1.100:3000)

🔑 Judge1 Login:
   ID: judge1
   Password: lps2026

🔑 Judge2 Login:
   ID: judge2
   Password: lps2026

📌 Tell them: Open this link on YOUR PHONE, click "Judges", login, 
   and enter scores. No need to come to the laptop!
```

**How it works:**
1. Judge opens link on their phone
2. Clicks "Judges" in top bar
3. Enters their judge ID and password
4. Selects a participant and enters scores (out of 50)
5. Scores save automatically
6. Your laptop screen updates every 10 seconds

---

## 📺 PROJECTOR SCREEN (Your Laptop)

**What to show on the big screen:**
- Main page → Scroll to **Leaderboard** section
- Leaderboard shows live rankings
- Updates automatically when judges submit scores

**What judges will see (on their phones):**
- List of participants
- Scoring form (hidden from projector)
- Final results section

---

## 🔐 JUDGE LOGIN CREDENTIALS

| Judge   | ID     | Password |
|---------|--------|----------|
| Judge 1 | judge1 | lps2026  |
| Judge 2 | judge2 | lps2026  |
| Admin   | admin  | lps2026  |

---

## ✅ QUICK CHECKLIST

- [ ] Server started (`node backend/server.js`)
- [ ] Browser open at http://localhost:3000
- [ ] Leaderboard section visible on projector
- [ ] Judges have the link for their phones
- [ ] Judges logged in and ready to score

---

## 🆘 TROUBLESHOOTING

**Registration not working?**
→ Server might be down. Run `node backend/server.js` again

**Judge can't access portal?**
→ Judge must be on same Wi-Fi as your laptop
→ Share the correct IP (check with `ipconfig`)

**Scores not showing?**
→ Leaderboard auto-refreshes every 10 seconds
→ Judge must have submitted scores

**Server crashed?**
→ Stop it (Ctrl+C) and run `node backend/server.js` again
→ All data is saved in `srai.db` — nothing lost

---

## 📋 KEY LINKS

- Main site: **http://localhost:3000**
- Judges: **http://YOUR_IP:3000** → Click "Judges"
- Leaderboard: Scroll down on main page
- Judges submit scores on THEIR PHONES — not your laptop!
