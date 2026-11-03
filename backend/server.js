const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const {
  initDB, addRegistration, getAllRegistrations, getRegistrationByEmail, removeRegistration,
  addScore, getAllScores, getScoresByEmail, getScoresByJudge, getScoreByEmailAndJudge,
  setWinners, getWinners, getStats, getLeaderboard, updateScoreTime, clearWinners
} = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '..')));

// ===== LEADERBOARD =====
app.get('/api/leaderboard', (req, res) => {
  try {
    const leaderboard = getLeaderboard();
    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== TIMER / TIME TAKEN =====
app.post('/api/scores/time', (req, res) => {
  try {
    const { email, judge_id, time_taken } = req.body;
    if (!email || !judge_id || !time_taken) {
      return res.status(400).json({ error: 'email, judge_id, and time_taken are required' });
    }
    updateScoreTime(email, judge_id, time_taken);
    res.json({ message: 'Time recorded successfully', time_taken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Sell A Random Idea API', version: '2.0.0' });
});

// ===== STATS =====
app.get('/api/stats', (req, res) => {
  try {
    const stats = getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== REGISTRATIONS =====
app.get('/api/registrations', (req, res) => {
  try {
    const regs = getAllRegistrations();
    // Attach score summary to each registration
    const allScores = getAllScores();
    const result = regs.map(reg => {
      const regScores = allScores.filter(s => s.email === reg.email);
      const scoresByJudge = {};
      regScores.forEach(s => {
        scoresByJudge[s.judge_id] = {
          absurdity: s.absurdity,
          delivery: s.delivery,
          persuasion: s.persuasion,
          audience: s.audience,
          total: s.total
        };
      });
      // Calculate average
      let avgTotal = 0;
      if (regScores.length > 0) {
        avgTotal = Math.round(regScores.reduce((sum, s) => sum + s.total, 0) / regScores.length);
      }
      return {
        id: reg.id,
        name: reg.name,
        email: reg.email,
        phone: reg.phone,
        idea: reg.idea,
        department: reg.department,
        created_at: reg.created_at,
        scores_by_judge: scoresByJudge,
        avg_total: avgTotal,
        num_judges: regScores.length
      };
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/registrations', (req, res) => {
  try {
    const { name, email, phone, idea, department } = req.body;
    if (!name || !email || !idea) {
      return res.status(400).json({ error: 'Name, email, and idea are required' });
    }
    // Check if already registered
    const existing = getRegistrationByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Already registered with this email' });
    }
    addRegistration({ name, email, phone, idea, department });
    res.status(201).json({ message: 'Registered successfully', email });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'Already registered with this email' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/registrations/:email', (req, res) => {
  try {
    removeRegistration(req.params.email);
    res.json({ message: 'Participant removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== SCORES =====
app.get('/api/scores', (req, res) => {
  try {
    const allScores = getAllScores();
    // Attach registration info to each score
    const regs = getAllRegistrations();
    const regMap = {};
    regs.forEach(r => { regMap[r.email] = r; });
    const result = allScores.map(s => ({
      ...s,
      name: regMap[s.email]?.name || 'Unknown',
      idea: regMap[s.email]?.idea || 'Unknown',
      time_taken: s.time_taken || null
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/scores/judge/:judgeId', (req, res) => {
  try {
    const scores = getScoresByJudge(req.params.judgeId);
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/scores', (req, res) => {
  try {
    const { email, judge_id, absurdity, delivery, persuasion, audience } = req.body;
    if (!email || !judge_id) {
      return res.status(400).json({ error: 'Email and judge_id are required' });
    }
    addScore({ email, judge_id, absurdity, delivery, persuasion, audience });
    res.json({ message: 'Score saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/scores/:email/:judgeId', (req, res) => {
  try {
    db.prepare('DELETE FROM scores WHERE email = ? AND judge_id = ?').run(req.params.email, req.params.judgeId);
    res.json({ message: 'Score removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== WINNERS =====
app.get('/api/winners', (req, res) => {
  try {
    const winners = getWinners();
    res.json(winners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/winners', (req, res) => {
  try {
    const { winners } = req.body;
    if (!Array.isArray(winners)) {
      return res.status(400).json({ error: 'Winners array is required' });
    }
    // Empty array = clear all winners
    if (winners.length === 0) {
      clearWinners();
      res.json({ message: 'Winners cleared' });
      return;
    }
    setWinners(winners);
    res.json({ message: 'Winners updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== CSV EXPORT =====
app.get('/api/export/csv', (req, res) => {
  try {
    const regs = getAllRegistrations();
    const allScores = getAllScores();

    // Calculate results
    const results = regs.map(reg => {
      const regScores = allScores.filter(s => s.email === reg.email);
      let total = 0;
      const breakdown = {};
      regScores.forEach(s => {
        total += s.total;
        breakdown[s.judge_id] = {
          absurdity: s.absurdity,
          delivery: s.delivery,
          persuasion: s.persuasion,
          audience: s.audience,
          total: s.total
        };
      });
      return {
        rank: 0,
        name: reg.name,
        email: reg.email,
        phone: reg.phone,
        idea: reg.idea,
        department: reg.department,
        total: regScores.length > 0 ? Math.round(total / regScores.length) : 0,
        num_judges: regScores.length,
        breakdown
      };
    });
    results.sort((a, b) => b.total - a.total);
    results.forEach((r, i) => r.rank = i + 1);

    // Build CSV
    let csv = 'Rank,Name,Email,Phone,Idea,Department,Average Score,Num Judges,Score Breakdown\n';
    results.forEach(r => {
      let breakdown = '';
      Object.entries(r.breakdown).forEach(([judge, s]) => {
        breakdown += `${judge}:A${s.absurdity},D${s.delivery},P${s.persuasion},U${s.audience},T${s.total}; `;
      });
      csv += `${r.rank},"${r.name}","${r.email}","${r.phone || ''}","${r.idea}","${r.department || ''}",${r.total},${r.num_judges},"${breakdown}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="SellARandomIdea_Registrations.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== FALLBACK: Serve index.html for all other routes =====
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// ===== INIT DATABASE & START SERVER =====
async function main() {
  await initDB();
  
  app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('  Sell A Random Idea - API Server');
    console.log('='.repeat(60));
    console.log(`  Server running at: http://localhost:${PORT}`);
    console.log(`  API endpoints: http://localhost:${PORT}/api/*`);
    console.log(`  Database: srai.db (SQLite)`);
    console.log('='.repeat(60));
    console.log('  Press Ctrl+C to stop');
    console.log('='.repeat(60));
  });
}

main().catch(err => { console.error('Server init error:', err); process.exit(1); });
