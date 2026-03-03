// analyzer.js
// Uses the HuggingFace Inference API — no WASM, no local model, no setup.
// Free tier works without a token (rate-limited). Add a free HF token for comfort.

'use strict';

// ── Config ────────────────────────────────────────────────────────────────────
const MODEL = 'meta-llama/Llama-3.2-3B-Instruct';
const HF_API_URL = 'https://router.huggingface.co/v1/chat/completions';
const HISTORY_KEY = 'jdHistory';
const MAX_HISTORY = 5;
const MAX_RETRIES = 3;   // model cold-start returns 503 — retry up to 3x
const RETRY_DELAY = 5000;
const DEFAULT_TOKEN = 'jhgjk'; // ← your hf_ token here

const CRITERIA = [
  { key: 'pain_points', label: 'Pain Points', icon: '🔥' },
  { key: 'seniority_match', label: 'Seniority Match', icon: '🎯' },
  { key: 'burnout_risk', label: 'Burnout Risk', icon: '⚡' },
  { key: 'skill_fit', label: 'Skill Fit', icon: '🛠' },
  { key: 'growth_potential', label: 'Growth', icon: '📈' },
];

// ── DOM ───────────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const show = (id) => $(id).style.display = id === 'state-result' ? 'flex' : 'block';
const hide = (id) => $(id).style.display = 'none';

function setLoading(html) {
  $('loading-txt').innerHTML = html;
}
function showError(msg) {
  hide('state-loading');
  show('state-error');
  $('err-msg').innerHTML = `⚠ ${msg}`;
}

// ── Score helpers ─────────────────────────────────────────────────────────────
const scoreClass = n => n >= 7 ? 'good' : n >= 4 ? 'mid' : 'poor';
const scoreColor = n => n >= 7 ? 'var(--green)' : n >= 4 ? 'var(--yellow)' : 'var(--red)';
const verdictText = n => {
  if (n >= 8) return '✦ Strong fit — worth pursuing';
  if (n >= 6) return '◆ Decent match — dig deeper';
  if (n >= 4) return '◇ Mixed signals — proceed with caution';
  return '✕ Poor fit — likely not worth it';
};

function median(data) {
  const scores = CRITERIA.map(c => Number(data[c.key]?.score) || 0).sort((a, b) => a - b);
  const m = Math.floor(scores.length / 2);
  return scores.length % 2 ? scores[m] : (scores[m - 1] + scores[m]) / 2;
}

// ── JSON repair ───────────────────────────────────────────────────────────────
function parseResult(raw) {
  const attempts = [
    raw.trim(),
    raw.match(/\{[\s\S]*\}/)?.[0],
  ].filter(Boolean);

  for (let s of attempts) {
    // close any open braces
    const open = (s.match(/\{/g) || []).length - (s.match(/\}/g) || []).length;
    if (open > 0) s += '}'.repeat(open);
    try {
      const obj = JSON.parse(s);
      // validate all 5 keys exist
      if (CRITERIA.every(c => obj[c.key]?.score !== undefined)) return obj;
    } catch { }
  }
  return null;
}

// ── Build messages (OpenAI chat format) ──────────────────────────────────────
function buildMessages(jd) {
  const body = (jd.body || '').slice(0, 2000);
  const sys = 'You are a job fit analyst. Rate the job on 5 criteria (1-10 scale). '
    + 'Reply ONLY with this JSON, no markdown: '
    + '{"pain_points":{"score":N,"reason":"one sentence"},'
    + '"seniority_match":{"score":N,"reason":"one sentence"},'
    + '"burnout_risk":{"score":N,"reason":"one sentence"},'
    + '"skill_fit":{"score":N,"reason":"one sentence"},'
    + '"growth_potential":{"score":N,"reason":"one sentence"},'
    + '"overall_median":N}';
  return [
    { role: 'system', content: sys },
    { role: 'user', content: 'Job: ' + (jd.title || '?') + ' at ' + (jd.company || '?') + '\n\n' + body }
  ];
}

// ── HuggingFace API call (OpenAI-compatible chat completions) ─────────────────
async function callHF(messages, token) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + token
  };
  const payload = JSON.stringify({
    model: MODEL, messages: messages,
    max_tokens: 400, temperature: 0.1, stream: false
  });

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 1) {
      setLoading('<strong>Retrying (' + attempt + '/' + MAX_RETRIES + ')…</strong><br>Waiting ' + (RETRY_DELAY / 1000) + 's');
      await new Promise(r => setTimeout(r, RETRY_DELAY));
    }

    const res = await fetch(HF_API_URL, { method: 'POST', headers: headers, body: payload });

    if (res.status === 503) {
      setLoading('<strong>Model warming up…</strong><br>Retrying in ' + (RETRY_DELAY / 1000) + 's');
      continue;
    }

    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      throw new Error('HF API ' + res.status + ': ' + txt.slice(0, 300));
    }

    const data = await res.json();
    const content = data && data.choices && data.choices[0] &&
      data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('Unexpected response: ' + JSON.stringify(data).slice(0, 200));
    return content;
  }

  throw new Error('Model unavailable after retries. Please try again.');
}

// ── Render result ─────────────────────────────────────────────────────────────
function renderResult(data, jd) {
  hide('state-loading');
  show('state-result');

  $('jd-meta').style.display = 'block';
  $('jd-title').textContent = jd.title || '—';
  $('jd-company').textContent = jd.company || '—';

  const med = data.overall_median ?? median(data);
  const rounded = Math.round(med * 10) / 10;

  const numEl = $('overall-num');
  numEl.textContent = rounded;
  numEl.className = `hero-num ${scoreClass(rounded)}`;
  $('overall-verdict').textContent = verdictText(rounded);

  const list = $('criteria-list');
  list.innerHTML = '';
  for (const { key, label, icon } of CRITERIA) {
    const item = data[key];
    if (!item) continue;
    const s = Math.min(10, Math.max(0, Number(item.score) || 0));
    list.insertAdjacentHTML('beforeend', `
      <div class="criterion">
        <div class="crit-top">
          <span class="crit-icon">${icon}</span>
          <span class="crit-name">${label}</span>
          <span class="crit-score" style="color:${scoreColor(s)}">${s}/10</span>
        </div>
        <div class="bar"><div class="bar-fill" style="width:0%;background:${scoreColor(s)}" data-w="${s * 10}%"></div></div>
        <div class="crit-reason">${item.reason || '—'}</div>
      </div>`);
  }
  // Animate bars
  requestAnimationFrame(() =>
    list.querySelectorAll('.bar-fill').forEach(el => {
      requestAnimationFrame(() => { el.style.width = el.dataset.w; });
    })
  );

  renderHistory('history-list', 'history-wrap');
}

// ── History ───────────────────────────────────────────────────────────────────
async function saveHistory(jd, data) {
  const { [HISTORY_KEY]: raw } = await chrome.storage.local.get(HISTORY_KEY);
  const hist = Array.isArray(raw) ? raw : [];
  hist.unshift({ jd, data, ts: Date.now() });
  await chrome.storage.local.set({ [HISTORY_KEY]: hist.slice(0, MAX_HISTORY) });
}

async function renderHistory(listId, wrapId) {
  const { [HISTORY_KEY]: raw } = await chrome.storage.local.get(HISTORY_KEY);
  const hist = Array.isArray(raw) ? raw : [];
  if (!hist.length) return;
  $(wrapId).style.display = 'block';
  const el = $(listId);
  el.innerHTML = '';
  for (const entry of hist) {
    const med = entry.data?.overall_median ?? median(entry.data ?? {});
    const rounded = Math.round(med * 10) / 10;
    const date = new Date(entry.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    el.insertAdjacentHTML('beforeend', `
      <div class="hist-item">
        <span class="hist-score" style="color:${scoreColor(rounded)}">${rounded}</span>
        <div class="hist-meta">
          <div class="hist-role">${entry.jd?.title || '—'}</div>
          <div class="hist-co">${entry.jd?.company || '—'}</div>
        </div>
        <span class="hist-date">${date}</span>
      </div>`);
  }
}

// ── Token: user override wins, else DEFAULT_TOKEN ─────────────────────────────
async function resolveToken() {
  const stored = await chrome.storage.local.get('hfToken');
  const userToken = stored.hfToken && stored.hfToken.trim();
  const token = userToken || DEFAULT_TOKEN;
  if (userToken) {
    $('hf-token').value = userToken;
    $('token-status').textContent = '✓ using your token';
    $('token-status').style.color = 'var(--green)';
  } else {
    $('hf-token').placeholder = 'Optional: paste hf_ token to override built-in';
    $('token-status').textContent = 'using built-in token';
    $('token-status').style.color = 'var(--muted)';
  }
  return token;
}

$('token-save-btn').addEventListener('click', async function () {
  const val = $('hf-token').value.trim();
  if (val) {
    await chrome.storage.local.set({ hfToken: val });
    $('token-status').textContent = '✓ your token saved';
    $('token-status').style.color = 'var(--green)';
  } else {
    await chrome.storage.local.remove('hfToken');
    $('token-status').textContent = 'cleared — using built-in token';
    $('token-status').style.color = 'var(--muted)';
  }
  $('token-save-btn').textContent = '✓';
  setTimeout(function () { $('token-save-btn').textContent = 'Save'; }, 1500);
});

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  const token = await resolveToken();

  const { pendingJD } = await chrome.storage.local.get('pendingJD');
  await chrome.storage.local.remove('pendingJD');

  if (!pendingJD?.body) {
    hide('state-loading');
    show('state-nojd');
    renderHistory('history-list-2', 'history-wrap-2');
    return;
  }

  $('jd-meta').style.display = 'block';
  $('jd-title').textContent = pendingJD.title || '—';
  $('jd-company').textContent = pendingJD.company || '—';
  setLoading('<strong>Calling HuggingFace…</strong><br>Usually 5–15 seconds');

  try {
    const messages = buildMessages(pendingJD);
    const generated = await callHF(messages, token);
    const parsed = parseResult(generated);

    if (!parsed) {
      showError('Could not parse model output.<br><br><span style="font-size:10px;opacity:.7">Raw: ' + generated.slice(0, 300) + '</span>');
      return;
    }

    if (!parsed.overall_median) parsed.overall_median = median(parsed);

    await saveHistory(pendingJD, parsed);
    renderResult(parsed, pendingJD);

  } catch (err) {
    showError(err.message || String(err));
  }
})();
