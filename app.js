// ===== CONFIG =====
const API_BASE = ''; // Same origin - Express serves static files
const JUDGE_PASSWORD = 'lps2026';
const ADMIN_JUDGES = ['admin', 'judge1', 'lead'];
let currentJudge = '';
let registrations = [];
let allScores = [];
let serverOnline = false;

// ===== API HELPERS =====
async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(API_BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    // Try to parse JSON response, but don't crash on non-JSON
    let data;
    try {
      data = await res.json();
    } catch {
      data = { error: res.statusText || 'Unexpected server response' };
    }
    if (!res.ok) throw new Error(data.error || 'API error');
    return data;
  } catch (err) {
    console.warn('API error:', path, err.message);
    // Return error info so the UI can display it
    return { _error: err.message };
  }
}

async function loadRegistrations() {
  const data = await apiFetch('/api/registrations');
  if (data && !data._error) { registrations = data; updateServerStatus(true); }
  else { updateServerStatus(false); }
  return (data && !data._error) ? data : [];
}

async function loadScores() {
  const data = await apiFetch('/api/scores');
  if (data && !data._error) { allScores = data; }
  return (data && !data._error) ? data : [];
}

async function loadWinners() {
  const data = await apiFetch('/api/winners');
  return (data && !data._error) ? data : [];
}

// ===== SERVER STATUS =====
function updateServerStatus(online) {
  serverOnline = online;
  const el = document.getElementById('serverStatus');
  if (el) {
    el.style.display = 'flex';
    el.classList.toggle('online', online);
    el.classList.toggle('offline', !online);
    el.querySelector('.status-text').textContent = online ? 'Connected' : 'Offline Mode';
  }
}

// ===== PARTICLES =====
(function() {
  const c = document.getElementById('particles');
  if (!c) return;
  const colors = ['#792D35', '#B58A50', '#9e4049', '#6a9b6a', '#c49530'];
  for (let i = 0; i < 25; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDuration = (10 + Math.random() * 15) + 's';
    p.style.animationDelay = (Math.random() * 12) + 's';
    p.style.width = p.style.height = (2 + Math.random() * 4) + 'px';
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.appendChild(p);
  }
})();

// ===== NAVBAR =====
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
});
if (navToggle) navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
document.querySelectorAll('.nav-links a').forEach(l => l.addEventListener('click', () => navLinks.classList.remove('open')));

// SMOOTH SCROLL
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    e.preventDefault();
    const t = document.querySelector(href);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ===== REGISTER FORM =====
const regForm = document.getElementById('registerForm');
if (regForm) {
  regForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = document.getElementById('registerBtn');
    const success = document.getElementById('registerSuccess');
    const error = document.getElementById('registerError');
    
    btn.disabled = true;
    btn.textContent = 'Registering...';
    success.style.display = 'none';
    error.style.display = 'none';
    
    const data = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      idea: document.getElementById('idea').value.trim(),
      department: document.getElementById('department').value.trim()
    };
    
    try {
      const result = await apiFetch('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      if (result && !result._error) {
        success.style.display = 'block';
        this.reset();
        setTimeout(() => { success.style.display = 'none'; }, 5000);
      } else {
        error.textContent = result && result._error ? result._error : 'Registration failed. Please try again.';
        error.style.display = 'block';
        setTimeout(() => { error.style.display = 'none'; }, 10000);
      }
    } catch (err) {
      error.textContent = err.message || 'Registration failed. Please try again.';
      error.style.display = 'block';
      setTimeout(() => { error.style.display = 'none'; }, 10000);
    }
    
    btn.disabled = false;
    btn.innerHTML = '<svg class="icon icon-rocket" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"></path><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"></path></svg> Register Now';
  });
}

// ===== JUDGES MODAL =====
const judgeModal = document.getElementById('judgeModal');
const judgeLogin = document.getElementById('judgeLogin');
const judgeDashboard = document.getElementById('judgeDashboard');
const judgeAuthForm = document.getElementById('judgeAuthForm');
const judgeAuthError = document.getElementById('judgeAuthError');

// Open
document.getElementById('openJudge')?.addEventListener('click', e => {
  e.preventDefault();
  judgeModal.classList.add('active');
  showJudgeLogin();
});
document.getElementById('judgeModalClose')?.addEventListener('click', () => judgeModal.classList.remove('active'));
judgeModal?.addEventListener('click', e => { if (e.target === judgeModal) judgeModal.classList.remove('active'); });

function showJudgeLogin() {
  judgeLogin.style.display = 'block';
  judgeDashboard.style.display = 'none';
  document.getElementById('judgeId').value = '';
  document.getElementById('judgePassword').value = '';
  judgeAuthError.style.display = 'none';
}

// Auth
judgeAuthForm?.addEventListener('submit', function(e) {
  e.preventDefault();
  const jid = document.getElementById('judgeId').value.trim().toLowerCase();
  const pw = document.getElementById('judgePassword').value;
  if (pw === JUDGE_PASSWORD) {
    currentJudge = jid;
    judgeLogin.style.display = 'none';
    judgeDashboard.style.display = 'block';
    document.getElementById('currentJudgeId').textContent = jid;
    loadDashboard();
  } else {
    judgeAuthError.style.display = 'block';
    document.getElementById('judgePassword').value = '';
  }
});

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  judgeDashboard.style.display = 'none';
  judgeLogin.style.display = 'block';
  currentJudge = '';
  document.getElementById('judgePassword').value = '';
  judgeAuthError.style.display = 'none';
});

// ===== DASHBOARD =====
async function loadDashboard() {
  if (!currentJudge) return;
  
  const regs = await loadRegistrations();
  const scores = await loadScores();
  
  // Stats
  document.getElementById('totalRegistered').textContent = regs.length;
  let scored = 0;
  regs.forEach(r => {
    const judgeScores = scores.filter(s => s.email === r.email && s.judge_id === currentJudge);
    if (judgeScores.length > 0 && judgeScores[0].total > 0) scored++;
  });
  document.getElementById('totalScored').textContent = scored;
  document.getElementById('pendingCount').textContent = regs.length - scored;
  
  // Warning for non-admin judges
  const isAnyJudge = !ADMIN_JUDGES.includes(currentJudge);
  document.getElementById('judgeWarning').style.display = (isAnyJudge && scored > 0) ? 'block' : 'none';
  
  // Build participants list
  const list = document.getElementById('participantsList');
  list.innerHTML = '';
  if (regs.length === 0) {
    list.innerHTML = '<p class="no-participants">No registrations yet.</p>';
    document.getElementById('resultsSection').style.display = 'none';
    return;
  }
  
  regs.forEach((reg, idx) => {
    const regScores = scores.filter(s => s.email === reg.email);
    const myScore = regScores.find(s => s.judge_id === currentJudge);
    const allJudgeScores = {};
    regScores.forEach(s => {
      allJudgeScores[s.judge_id] = {
        absurdity: s.absurdity,
        delivery: s.delivery,
        persuasion: s.persuasion,
        audience: s.audience,
        total: s.total
      };
    });
    let avgTotal = 0;
    if (regScores.length > 0) {
      avgTotal = Math.round(regScores.reduce((sum, s) => sum + s.total, 0) / regScores.length);
    }
    
    const card = document.createElement('div');
    card.className = 'participant-card';
    
    let scoringHTML = '';
    if (myScore) {
      scoringHTML = `<div class="participant-total">${myScore.total} <span class="scored-badge"><svg class="icon icon-check" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span></div>`;
    } else {
      const maxes = [
        {c:'absurdity', l:'Absurd', m:20}, {c:'delivery', l:'Dlvr', m:15},
        {c:'persuasion', l:'Persu', m:10}, {c:'audience', l:'Audi', m:5}
      ];
      scoringHTML = '<div class="participant-scoring">';
      maxes.forEach(m => {
        scoringHTML += `<div class="score-group"><label>${m.l}</label><input type="number" min="0" max="${m.m}" data-email="${escAttr(reg.email)}" data-criteria="${m.c}" data-max="${m.m}" onchange="onScore(this)"></div>`;
      });
      scoringHTML += '<div class="participant-total">-</div></div>';
    }
    
    let deleteHTML = '';
    if (ADMIN_JUDGES.includes(currentJudge)) {
      deleteHTML = `<button class="participant-delete" onclick="removeParticipant('${escAttr(reg.email)}')"><svg class="icon icon-trash" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg> Remove</button>`;
    }
    
    // Check if time_taken exists for this participant from any judge
    let timeTakenDisplay = '';
    const timeTaken = regScores.find(s => s.time_taken);
    if (timeTaken) {
      timeTakenDisplay = `<p class="participant-time"><svg class="icon icon-timer" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> ${escHtml(timeTaken.time_taken)}</p>`;
    }
    
    card.innerHTML = `
      <div class="participant-info">
        <h4>${escHtml(reg.name)}</h4>
        <p>${escHtml(reg.email)} ${reg.department ? '| ' + escHtml(reg.department) : ''}</p>
        <p class="participant-idea">"${escHtml(reg.idea)}"</p>
        ${timeTakenDisplay}
      </div>
      ${scoringHTML}
      ${deleteHTML}
    `;
    list.appendChild(card);
  });
  
  updateResults();
}

function onScore(input) {
  const max = parseInt(input.dataset.max);
  let val = parseInt(input.value) || 0;
  val = Math.max(0, Math.min(max, val));
  input.value = val;
  
  // Update total in card
  const card = input.closest('.participant-card');
  const totalEl = card.querySelector('.participant-total');
  const inputs = card.querySelectorAll('.score-group input');
  let total = 0;
  let filled = 0;
  inputs.forEach(inp => {
    if (inp.value !== '') { total += parseInt(inp.value); filled++; }
  });
  totalEl.innerHTML = filled > 0 ? (total + ' <span class="scored-badge"><svg class="icon icon-check" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>') : '-';
  
  saveAllScores();
  updateResults();
  updateStats();
}

async function saveAllScores() {
  document.querySelectorAll('.score-group input').forEach(inp => {
    const email = inp.dataset.email;
    const criteria = inp.dataset.criteria;
    const val = parseInt(inp.value) || 0;
    
    // Update local data
    const existing = allScores.find(s => s.email === email && s.judge_id === currentJudge);
    if (existing) {
      existing[criteria] = val;
      existing.total = (existing.absurdity||0) + (existing.delivery||0) + (existing.persuasion||0) + (existing.audience||0);
    } else {
      allScores.push({
        email, judge_id: currentJudge,
        absurdity: criteria === 'absurdity' ? val : 0,
        delivery: criteria === 'delivery' ? val : 0,
        persuasion: criteria === 'persuasion' ? val : 0,
        audience: criteria === 'audience' ? val : 0,
        total: 0
      });
      // Recalc total
      const s = allScores.find(sc => sc.email === email && sc.judge_id === currentJudge);
      s.total = (s.absurdity||0) + (s.delivery||0) + (s.persuasion||0) + (s.audience||0);
    }
  });
  
  // Send to server
  document.querySelectorAll('.score-group input').forEach(inp => {
    const email = inp.dataset.email;
    const criteria = inp.dataset.criteria;
    const val = parseInt(inp.value) || 0;
    
    // Find or create the score entry
    let entry = allScores.find(s => s.email === email && s.judge_id === currentJudge);
    
    const payload = { email, judge_id: currentJudge };
    if (criteria === 'absurdity') payload.absurdity = val;
    else if (criteria === 'delivery') payload.delivery = val;
    else if (criteria === 'persuasion') payload.persuasion = val;
    else if (criteria === 'audience') payload.audience = val;
    
    // We'll do individual score updates
    const existing = allScores.find(s => s.email === email && s.judge_id === currentJudge);
    if (existing) {
      existing[criteria] = val;
      existing.total = (existing.absurdity||0) + (existing.delivery||0) + (existing.persuasion||0) + (existing.audience||0);
    }
  });
  
  // Rebuild and send all scores for this judge
  const inputs = document.querySelectorAll('.score-group input');
  const scoreMap = {};
  inputs.forEach(inp => {
    const email = inp.dataset.email;
    if (!scoreMap[email]) scoreMap[email] = { absurdity:0, delivery:0, persuasion:0, audience:0 };
    scoreMap[email][inp.dataset.criteria] = parseInt(inp.value) || 0;
  });
  
  // Send each participant's score
  Object.entries(scoreMap).forEach(([email, s]) => {
    apiFetch('/api/scores', {
      method: 'POST',
      body: JSON.stringify({
        email,
        judge_id: currentJudge,
        absurdity: s.absurdity,
        delivery: s.delivery,
        persuasion: s.persuasion,
        audience: s.audience
      })
    }).catch(() => {});
  });
}

function updateStats() {
  loadScores().then(scores => {
    let scored = 0;
    registrations.forEach(r => {
      const s = scores.find(s => s.email === r.email && s.judge_id === currentJudge);
      if (s && s.total > 0) scored++;
    });
    document.getElementById('totalScored').textContent = scored;
    document.getElementById('pendingCount').textContent = registrations.length - scored;
  });
}

// ===== REMOVE PARTICIPANT =====
async function removeParticipant(email) {
  if (!confirm('Remove this participant? This cannot be undone.')) return;
  const result = await apiFetch('/api/registrations/' + encodeURIComponent(email), { method: 'DELETE' });
  if (result && !result._error) {
    loadDashboard();
  }
}

// ===== RESULTS =====
async function updateResults() {
  const regs = await loadRegistrations();
  const scores = await loadScores();
  
  const results = regs.map(r => {
    const regScores = scores.filter(s => s.email === r.email);
    let total = 0;
    regScores.forEach(s => { total += s.total; });
    const count = regScores.length;
    const avgTotal = count > 0 ? Math.round(total / count) : 0;
    return { name: r.name, email: r.email, idea: r.idea, department: r.department, total: avgTotal, count, scored: count > 0 };
  });
  
  results.sort((a, b) => b.total - a.total);
  const hasScored = results.some(r => r.scored);
  const sec = document.getElementById('resultsSection');
  const list = document.getElementById('resultsList');
  
  if (hasScored) {
    sec.style.display = 'block';
    list.innerHTML = '';
    const medals = [
        '<svg class="icon icon-medal gold-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
        '<svg class="icon icon-medal silver-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
        '<svg class="icon icon-medal bronze-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>'
    ];
    results.filter(r => r.scored).forEach((r, i) => {
      const item = document.createElement('div');
      item.className = 'result-item';
      item.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px">
          <span class="result-rank">${medals[i] || (i+1)}</span>
          <div>
            <span class="result-name">${escHtml(r.name)}</span>
            <span class="result-idea"> - "${escHtml(r.idea)}"</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="result-score">${r.total}</span>
          <span style="font-size:0.7rem;color:var(--muted-dark)">${r.count} judge${r.count>1?'s':''}</span>
        </div>
      `;
      list.appendChild(item);
    });
  } else {
    sec.style.display = 'none';
  }
}

// ===== EXPORT CSV =====
document.getElementById('exportBtn')?.addEventListener('click', () => {
  if (serverOnline) {
    window.open('/api/export/csv', '_blank');
  } else {
    alert('CSV export requires server connection. Please start the backend server.');
  }
});

// ===== SET WINNERS =====
const winnersModal = document.getElementById('winnersModal');
document.getElementById('setWinnersBtn')?.addEventListener('click', async () => {
  winnersModal?.classList.add('active');
  // Populate winners from leaderboard
  const leaderboard = await apiFetch('/api/leaderboard');
  const note = document.getElementById('leaderboardSourceNote');
  if (leaderboard && leaderboard.length > 0) {
    const top3 = leaderboard.slice(0, 3);
    // 1st place
    if (top3[0]) {
      document.getElementById('winner1Name').value = top3[0].name || '';
      document.getElementById('winner1Idea').value = top3[0].idea || '';
    }
    // 2nd place
    if (top3[1]) {
      document.getElementById('winner2Name').value = top3[1].name || '';
      document.getElementById('winner2Idea').value = top3[1].idea || '';
    }
    // 3rd place
    if (top3[2]) {
      document.getElementById('winner3Name').value = top3[2].name || '';
      document.getElementById('winner3Idea').value = top3[2].idea || '';
    }
    note.style.display = 'block';
  } else {
    // No data — show all fields empty
    ['winner1Name','winner1Idea','winner2Name','winner2Idea','winner3Name','winner3Idea']
      .forEach(id => document.getElementById(id).value = '');
    note.style.display = 'none';
  }
});
document.getElementById('winnersModalClose')?.addEventListener('click', () => winnersModal?.classList.remove('active'));
winnersModal?.addEventListener('click', e => { if (e.target === winnersModal) winnersModal.classList.remove('active'); });

document.getElementById('winnersForm')?.addEventListener('submit', async function(e) {
  e.preventDefault();
  const w1 = document.getElementById('winner1Name').value.trim();
  const i1 = document.getElementById('winner1Idea').value.trim();
  if (!w1) { alert('At least 1st place is required!'); return; }
  
  const winners = [];
  if (w1) winners.push({name:w1, idea:i1});
  const w2n = document.getElementById('winner2Name').value.trim();
  if (w2n) winners.push({name:w2n, idea: document.getElementById('winner2Idea').value.trim()});
  const w3n = document.getElementById('winner3Name').value.trim();
  if (w3n) winners.push({name:w3n, idea: document.getElementById('winner3Idea').value.trim()});
  
  const result = await apiFetch('/api/winners', {
    method: 'POST',
    body: JSON.stringify({ winners })
  });
  
  if (result && !result._error) {
    winnersModal.classList.remove('active');
    updateWinnersPage();
    alert('Winners saved!');
  }
});

// ===== WINNERS PAGE =====
async function updateWinnersPage() {
  const winners = await loadWinners();
  const sec = document.getElementById('winners');
  if (!sec) return;
  
  if (winners && winners.length > 0) {
    document.getElementById('winnersDesc').textContent = 'Congratulations to our amazing participants!';
    const ph = document.getElementById('winnersPlaceholder');
    if (ph) ph.style.display = 'none';
    
    // Remove old winners display if exists
    const old = sec.querySelector('.winners-display');
    if (old) old.remove();
    
    const grid = document.createElement('div');
    grid.className = 'winners-display';
    const medals = [
      '<svg class="icon icon-medal gold-medal" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
      '<svg class="icon icon-medal silver-medal" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
      '<svg class="icon icon-medal bronze-medal" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>'
    ];
    const classes = ['gold', 'silver', 'bronze'];
    
    winners.forEach((w, i) => {
      const card = document.createElement('div');
      card.className = `winner-card ${classes[i] || ''}`;
      card.innerHTML = `
        <div class="winner-rank">${medals[i] || (i+1)}</div>
        <div class="winner-name">${escHtml(w.name)}</div>
        <div class="winner-idea">"${escHtml(w.idea || '')}"</div>
      `;
      grid.appendChild(card);
    });
    sec.querySelector('.container').appendChild(grid);
  }
}

// ===== LEADERBOARD =====
async function loadLeaderboard() {
  const data = await apiFetch('/api/leaderboard');
  if (data) renderLeaderboard(data);
}

function renderLeaderboard(results) {
  const container = document.getElementById('leaderboardContainer');
  if (!container) return;
  
  if (!results || results.length === 0) {
    container.innerHTML = `
      <div class="leaderboard-empty">
        <div class="empty-icon"><svg class="icon icon-trophy" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg></div>
        <p>No participants yet. Be the first to register!</p>
      </div>
    `;
    return;
  }
  
  // Find max score for bar widths
  const maxScore = Math.max(...results.map(r => r.avg_score), 50);
  
  let html = `<table class="leaderboard-table"><thead><tr>
    <th>Rank</th>
    <th>Participant</th>
    <th>Department</th>
    <th>Judges</th>
    <th>Avg Score</th>
  </tr></thead><tbody>`;
  
  results.forEach(r => {
    const rankClass = r.rank <= 3 ? ` rank-${r.rank}` : '';
    const rankIcon = r.rank === 1 ? '<svg class="icon icon-medal gold-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>' : r.rank === 2 ? '<svg class="icon icon-medal silver-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>' : r.rank === 3 ? '<svg class="icon icon-medal bronze-medal" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>' : `#${r.rank}`;
    const rankDisplay = r.rank <= 3 ? rankIcon : rankIcon;
    const scorePercent = maxScore > 0 ? Math.min((r.avg_score / maxScore) * 100, 100) : 0;
    const barClass = r.avg_score >= 40 ? 'high' : r.avg_score >= 25 ? 'mid' : 'low';
    
    html += `<tr class="${rankClass}">
      <td><span class="lb-rank ${r.rank <= 3 ? 'lb-rank-' + r.rank : ''}">${rankDisplay}</span></td>
      <td>
        <div class="lb-name">${escHtml(r.name)}</div>
        <div class="lb-idea">"${escHtml(r.idea)}"</div>
      </td>
      <td><span class="lb-dept">${escHtml(r.department) || '-'}</span></td>
      <td>
        <div class="lb-judges">${r.num_judges} judge${r.num_judges !== 1 ? 's' : ''}</div>
        <div class="lb-score-bar"><div class="lb-score-bar-fill ${barClass}" style="width:${scorePercent}%"></div></div>
      </td>
      <td><span class="lb-score">${r.avg_score}</span></td>
    </tr>`;
  });
  
  html += '</tbody></table>';
  container.innerHTML = html;
}

// ===== TIMER =====
let timerState = { running: false, paused: false, interval: null, timeLeft: 300, total: 300, selectedEmail: '', selectedName: '', selectedIdea: '' };
const TIMER_TOTAL = 300; // 5 minutes in seconds

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function playBuzzer(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    if (type === 'warning') {
      // Short beeps - 3 quick beeps
      oscillator.frequency.value = 880;
      oscillator.type = 'square';
      gainNode.gain.value = 0.3;
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.15);
      const beep2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      beep2.connect(gain2);
      gain2.connect(ctx.destination);
      beep2.frequency.value = 880;
      beep2.type = 'square';
      gain2.gain.value = 0.3;
      beep2.start(ctx.currentTime + 0.2);
      beep2.stop(ctx.currentTime + 0.35);
      const beep3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      beep3.connect(gain3);
      gain3.connect(ctx.destination);
      beep3.frequency.value = 880;
      beep3.type = 'square';
      gain3.gain.value = 0.3;
      beep3.start(ctx.currentTime + 0.4);
      beep3.stop(ctx.currentTime + 0.55);
    } else {
      // Long buzzer - time's up
      oscillator.frequency.value = 660;
      oscillator.type = 'square';
      gainNode.gain.value = 0.4;
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.6);
    }
  } catch(e) {
    console.warn('Audio not available:', e);
  }
}

function updateTimerDisplay() {
  const timeEl = document.getElementById('timerTime');
  const ringEl = document.getElementById('timerRing');
  const circumference = 2 * Math.PI * 90; // 565.48
  const progress = timerState.timeLeft / TIMER_TOTAL;
  const offset = circumference * (1 - progress);
  
  timeEl.textContent = formatTime(timerState.timeLeft);
  ringEl.style.strokeDashoffset = offset;
  
  // Color transitions
  timeEl.className = 'timer-time';
  ringEl.classList.remove('warning', 'danger');
  
  if (timerState.timeLeft <= 60 && timerState.timeLeft > 0) {
    timeEl.classList.add('danger');
    ringEl.classList.add('danger');
  } else if (timerState.timeLeft <= 60) {
    // Already at 0
  } else if (timerState.timeLeft <= 120) {
    timeEl.classList.add('warning');
    ringEl.classList.add('warning');
  }
  
  // Status text
  const statusEl = document.getElementById('timerStatus');
  if (timerState.timeLeft <= 60 && timerState.timeLeft > 0 && !timerState.paused) {
    statusEl.innerHTML = '<svg class="icon icon-alert-triangle" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> One minute left!';
    statusEl.style.color = '#c43030';
  } else if (timerState.timeLeft <= 60) {
    statusEl.textContent = 'TIME UP!';
    statusEl.style.color = '#c43030';
  } else if (timerState.paused) {
    statusEl.textContent = 'Paused';
    statusEl.style.color = 'var(--accent)';
  } else if (timerState.running) {
    statusEl.textContent = 'In Progress';
    statusEl.style.color = 'var(--accent)';
  } else {
    statusEl.textContent = 'Ready';
    statusEl.style.color = 'var(--muted-sand)';
  }
}

function startTimer() {
  if (timerState.timeLeft <= 0) return;
  timerState.running = true;
  timerState.paused = false;
  timerState.interval = setInterval(() => {
    timerState.timeLeft--;
    updateTimerDisplay();
    
    // Warning at 1 minute
    if (timerState.timeLeft === 60) {
      playBuzzer('warning');
    }
    
    // Time's up
    if (timerState.timeLeft <= 0) {
      clearInterval(timerState.interval);
      timerState.interval = null;
      timerState.running = false;
      playBuzzer('timeout');
      updateTimerDisplay();
      updateTimerButtons();
    }
  }, 1000);
  updateTimerButtons();
  updateTimerDisplay();
}

function pauseTimer() {
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  timerState.paused = true;
  updateTimerButtons();
  updateTimerDisplay();
}

function resumeTimer() {
  startTimer();
}

function resetTimer() {
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  timerState.running = false;
  timerState.paused = false;
  timerState.timeLeft = TIMER_TOTAL;
  updateTimerDisplay();
  updateTimerButtons();
}

function endTimer() {
  if (!timerState.selectedEmail) {
    alert('Please select a participant first!');
    return;
  }
  
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  
  timerState.running = false;
  
  const timeTaken = TIMER_TOTAL - timerState.timeLeft;
  const minutes = Math.floor(timeTaken / 60);
  const seconds = timeTaken % 60;
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')} (${timeTaken}s)`;
  
  // Save to database
  apiFetch('/api/scores/time', {
    method: 'POST',
    body: JSON.stringify({
      email: timerState.selectedEmail,
      judge_id: currentJudge,
      time_taken: timeStr
    })
  }).then(() => {
    const lastTimeEl = document.getElementById('timerLastTime');
    const lastValueEl = document.getElementById('timerLastValue');
    lastTimeEl.style.display = 'block';
    lastValueEl.textContent = timeStr;
    
    // Refresh participants list to show time
    loadDashboard();
  }).catch(err => {
    console.error('Failed to save time:', err);
  });
  
  // Show last time
  const lastTimeEl = document.getElementById('timerLastTime');
  const lastValueEl = document.getElementById('timerLastValue');
  lastTimeEl.style.display = 'block';
  lastValueEl.textContent = timeStr;
  
  // Play end buzzer
  playBuzzer('timeout');
  
  updateTimerButtons();
  updateTimerDisplay();
}

function updateTimerButtons() {
  document.getElementById('timerStart').style.display = (!timerState.running && !timerState.paused && timerState.timeLeft === TIMER_TOTAL) ? 'inline-flex' : 'none';
  document.getElementById('timerPause').style.display = timerState.running ? 'inline-flex' : 'none';
  document.getElementById('timerResume').style.display = timerState.paused ? 'inline-flex' : 'none';
}

function populateTimerDropdown() {
  const select = document.getElementById('timerParticipant');
  select.innerHTML = '<option value="">-- Choose Participant --</option>';
  
  if (registrations.length === 0) {
    select.innerHTML += '<option value="">No participants registered</option>';
    return;
  }
  
  // Sort alphabetically
  const sorted = [...registrations].sort((a, b) => a.name.localeCompare(b.name));
  sorted.forEach(reg => {
    const opt = document.createElement('option');
    opt.value = reg.email;
    opt.textContent = `${reg.name} — ${reg.idea}`;
    select.appendChild(opt);
  });
}

function selectParticipant(email) {
  const reg = registrations.find(r => r.email === email);
  if (!reg) return;
  
  timerState.selectedEmail = reg.email;
  timerState.selectedName = reg.name;
  timerState.selectedIdea = reg.idea;
  
  document.getElementById('tpiName').textContent = reg.name;
  document.getElementById('tpiIdea').textContent = `"${reg.idea}"`;
  document.getElementById('timerParticipantInfo').style.display = 'block';
  
  // Reset timer for new participant
  resetTimer();
}

// Timer event listeners
document.addEventListener('DOMContentLoaded', () => {
  // Timer open/close
  document.getElementById('openTimer')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('timerOverlay').classList.add('active');
    // Refresh participant list
    loadRegistrations().then(() => populateTimerDropdown());
  });
  
  document.getElementById('timerClose')?.addEventListener('click', () => {
    document.getElementById('timerOverlay').classList.remove('active');
    resetTimer();
  });
  
  // Timer controls
  document.getElementById('timerStart')?.addEventListener('click', startTimer);
  document.getElementById('timerPause')?.addEventListener('click', pauseTimer);
  document.getElementById('timerResume')?.addEventListener('click', resumeTimer);
  document.getElementById('timerReset')?.addEventListener('click', resetTimer);
  document.getElementById('timerEnd')?.addEventListener('click', endTimer);
  
  // Participant selection
  document.getElementById('timerParticipant')?.addEventListener('change', (e) => {
    selectParticipant(e.target.value);
  });
  
  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('timerOverlay').classList.contains('active')) return;
    
    if (e.key === 'Escape') {
      document.getElementById('timerOverlay').classList.remove('active');
      resetTimer();
    }
    if (e.key === 's' && !timerState.running && !timerState.paused) startTimer();
    if (e.key === 'p' && timerState.running) pauseTimer();
    if (e.key === 'r' && timerState.paused) resumeTimer();
    if (e.key === 'R' && !timerState.running) resetTimer();
  });
});

// ===== UTILS =====
function escHtml(s) { if (!s) return ''; const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function escAttr(s) { if (!s) return ''; return s.replace(/"/g, '&quot;'); }

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  updateWinnersPage();
  loadLeaderboard();
  
  // Auto-refresh leaderboard every 10 seconds
  setInterval(() => {
    loadLeaderboard();
  }, 10000);
  
  // Server status indicator styles
  const statusStyle = document.createElement('style');
  statusStyle.textContent = `
    .server-status{position:fixed;bottom:20px;right:20px;padding:8px 16px;border-radius:50px;font-size:0.75rem;font-weight:700;display:flex;align-items:center;gap:6px;z-index:999;background:rgba(48,37,34,0.95);backdrop-filter:blur(10px);border:1px solid rgba(181,138,80,0.3);color:var(--muted-sand);opacity:0;transition:opacity 0.3s}
    .server-status.show{opacity:1}
    .server-status.online{border-color:rgba(106,155,106,0.5)}
    .server-status.online .status-dot{background:#6a9b6a}
    .server-status.offline{border-color:rgba(168,48,48,0.5)}
    .server-status.offline .status-dot{background:#a83030}
    .status-dot{width:6px;height:6px;border-radius:50%;animation:pulse 2s ease-in-out infinite}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
  `;
  document.head.appendChild(statusStyle);
  
  // Show server status briefly
  setTimeout(() => {
    const el = document.getElementById('serverStatus');
    if (el) {
      el.classList.add('show');
      setTimeout(() => el.classList.remove('show'), 3000);
    }
  }, 2000);
});

// ===== CONSOLE =====
console.log('%c[Sell A Random Idea]', 'font-size:22px;font-weight:bold;color:#792D35;');
console.log('%cLiterature & Public Speaking Division - NFSU Tripura Campus', 'font-size:13px;color:#4a3830;');
console.log('%cAPI: /api/health | Password: lps2026 | Admin: admin, judge1, lead', 'font-size:11px;color:#b8a88e;');
