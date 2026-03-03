// content.js
(function () {
  'use strict';

  // ── Is this a job page? ────────────────────────────────────────────────────
  function isJobPage() {
    const url  = location.href;
    const urlHints = [/linkedin\.com\/jobs/, /naukri\.com/, /indeed\.com/, /glassdoor\.co/, /\/jobs?\//i, /\/careers?\//i, /job-detail/i, /job-posting/i];
    if (urlHints.some(r => r.test(url))) return true;
    const text = document.body?.innerText || '';
    const hits = ['responsibilities', 'requirements', 'qualifications', 'what you will do', 'about the role']
      .filter(k => text.toLowerCase().includes(k));
    return hits.length >= 2;
  }

  // ── DOM extraction ─────────────────────────────────────────────────────────
  function extract() {
    const titleSel = [
      'h1.job-title', 'h1[class*="title"]', 'h1[class*="job"]',
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      '.jobs-unified-top-card__job-title', '.jd-header-title', 'h1'
    ];
    const companySel = [
      '.jobs-unified-top-card__company-name',
      '[data-testid="jobsearch-JobInfoHeader-companyName"]',
      '.company-name', '.jd-header-comp-name', '.topcard__org-name-link'
    ];
    const bodySel = [
      '.job-description', '#job-description',
      '[data-testid="job-description"]',
      '.jobs-description__content', '.jobs-description-content__text',
      '#jobDescriptionText', '.jd-desc', '[class*="jobDescription"]',
      'article', 'main'
    ];

    const first = (sels) => {
      for (const s of sels) {
        const el = document.querySelector(s);
        if (el?.innerText?.trim()) return el.innerText.trim();
      }
      return '';
    };

    const title   = first(titleSel).slice(0, 200) || document.title.slice(0, 200) || 'Unknown Role';
    const company = first(companySel).slice(0, 150) || 'Unknown Company';
    const body    = first(bodySel).slice(0, 4000) ||
                    (document.body?.innerText || '').trim().slice(0, 4000);

    return { title, company, body, url: location.href };
  }

  // ── Floating button ────────────────────────────────────────────────────────
  function injectButton() {
    if (document.getElementById('itjr-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'itjr-btn';
    btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><span style="margin-left:7px">Analyze JD</span>`;

    Object.assign(btn.style, {
      position: 'fixed', bottom: '24px', right: '24px', zIndex: '2147483647',
      display: 'flex', alignItems: 'center',
      padding: '10px 18px',
      background: 'linear-gradient(135deg,#0f172a,#1e3a5f)',
      color: '#e2e8f0', border: '1px solid #334155', borderRadius: '28px',
      fontFamily: 'system-ui,sans-serif', fontSize: '13px', fontWeight: '600',
      cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      transition: 'all 0.15s ease'
    });

    btn.onmouseenter = () => { btn.style.background = 'linear-gradient(135deg,#1e3a5f,#1d4ed8)'; btn.style.transform = 'translateY(-2px)'; };
    btn.onmouseleave = () => { btn.style.background = 'linear-gradient(135deg,#0f172a,#1e3a5f)'; btn.style.transform = ''; };

    btn.onclick = async () => {
      const jd = extract();
      if (!jd.body || jd.body.length < 80) {
        btn.querySelector('span').textContent = '⚠ No JD text found';
        setTimeout(() => { btn.querySelector('span').textContent = 'Analyze JD'; }, 2500);
        return;
      }
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Opening…';
      await chrome.storage.local.set({ pendingJD: { ...jd, ts: Date.now() } });
      chrome.runtime.sendMessage({ action: 'openAnalyzer' }, () => {
        btn.disabled = false;
        btn.querySelector('span').textContent = 'Analyze JD';
      });
    };

    document.body.appendChild(btn);
  }

  // ── Init + SPA watch ───────────────────────────────────────────────────────
  function init() {
    if (isJobPage()) injectButton();
    let last = location.href;
    new MutationObserver(() => {
      if (location.href === last) return;
      last = location.href;
      setTimeout(() => {
        if (isJobPage()) injectButton();
        else document.getElementById('itjr-btn')?.remove();
      }, 1200);
    }).observe(document.body, { subtree: true, childList: true });
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();
})();
