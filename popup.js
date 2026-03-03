// popup.js
'use strict';
const sc = n => n >= 7 ? '#4ade80' : n >= 4 ? '#fbbf24' : '#f87171';

(async () => {
  const { jdHistory: raw } = await chrome.storage.local.get('jdHistory');
  const hist = Array.isArray(raw) ? raw : [];
  const list = document.getElementById('list');
  if (!hist.length) return;
  list.innerHTML = '';
  for (const e of hist) {
    const med = e.data?.overall_median ?? 0;
    const r   = Math.round(med * 10) / 10;
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<span class="sc" style="color:${sc(r)}">${r}</span>
      <div class="meta"><div class="role">${e.jd?.title||'—'}</div><div class="co">${e.jd?.company||'—'}</div></div>`;
    list.appendChild(div);
  }
})();

document.getElementById('open').onclick = () => {
  chrome.windows.create({ url: chrome.runtime.getURL('analyzer.html'), type:'popup', width:500, height:720, focused:true });
  window.close();
};
