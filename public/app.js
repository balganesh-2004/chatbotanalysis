// public/app.js
const api = (p) => `/api${p}`;

// Save conversation and reset fields
document.getElementById('saveBtn')?.addEventListener('click', async (e) => {
  e.preventDefault(); // prevent form navigation if inside a form

  const get = (id) => document.getElementById(id);
  const val = (id) => get(id)?.value?.trim();

  const payload = {
    userQuery: val('userQuery'),
    botResponse: val('botResponse'),
    intent: val('intent'),
    tags: (val('tags') || '').split(',').map(s => s.trim()).filter(Boolean),
    latencyMs: Number(val('latencyMs') || 0),
    rating: Number(val('rating') || 0),
    language: val('language'),
    sessionId: val('sessionId'),
    userId: val('userId')
  };

  if (!payload.userQuery || !payload.botResponse) {
    alert('Please fill user query and bot response.');
    return;
  }

  const res = await fetch(api('/conversations'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    alert('Saved');
    ['userQuery','botResponse','intent','tags','latencyMs','rating','language','sessionId','userId']
      .forEach(id => { const el = get(id); if (el) el.value = ''; });
    get('userQuery')?.focus();
  } else {
    const err = await res.json().catch(() => ({}));
    alert(`Save failed: ${err.error || res.status}`);
  }
});

// Search
document.getElementById('searchBtn')?.addEventListener('click', async () => {
  const q = document.getElementById('searchText')?.value?.trim() || '';
  const res = await fetch(api(`/conversations?q=${encodeURIComponent(q)}`));
  const data = await res.json();
  const list = data.results || [];
  const container = document.getElementById('searchResults');
  container.innerHTML = list.map(row => `
    <div class="card">
      <div><b>Intent:</b> ${row.intent || 'unknown'}</div>
      <div><b>Query:</b> ${row.userQuery || ''}</div>
      <div><b>Response:</b> ${row.botResponse || ''}</div>
      <div><b>Tags:</b> ${(row.tags || []).join(', ')}</div>
      <div><b>Latency:</b> ${row.latencyMs || 0} ms</div>
      <div><b>Rating:</b> ${row.rating || '-'}</div>
      <div><b>Time:</b> ${row.timestamp ? new Date(row.timestamp).toLocaleString() : ''}</div>
    </div>
  `).join('') || 'No results';
});

// Similar
document.getElementById('similarBtn')?.addEventListener('click', async () => {
  const text = document.getElementById('similarText')?.value?.trim();
  if (!text) return;
  const wc = text.split(/\s+/).filter(Boolean).length;
  const threshold = wc < 5 ? 0.35 : 0.55;

  const res = await fetch(api(`/conversations/similar?text=${encodeURIComponent(text)}&threshold=${threshold}`));
  const data = await res.json();
  const list = data.results || [];
  const container = document.getElementById('similarResults');
  container.innerHTML = list.map(x => `
    <div class="card">
      <div><b>Score:</b> ${(x.score * 100).toFixed(1)}%</div>
      <div><b>Intent:</b> ${x.intent || 'unknown'}</div>
      <div><b>Query:</b> ${x.userQuery || ''}</div>
      <div><b>Time:</b> ${x.timestamp ? new Date(x.timestamp).toLocaleString() : ''}</div>
    </div>
  `).join('') || 'No similar issues found';
});
