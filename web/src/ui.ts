export function renderAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Alifeo Supplier Outreach — suppler.alifeo.com</title>
  <style>
    :root {
      --bg: #0b0f19;
      --card: #111827;
      --border: #1f2937;
      --text: #f3f4f6;
      --muted: #9ca3af;
      --accent: #d97706;
      --accent-hover: #f59e0b;
      --green: #10b981;
      --red: #ef4444;
      --blue: #3b82f6;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .hidden { display: none !important; }
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 16px;
    }
    .btn {
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 9px 16px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn:hover { background: var(--accent-hover); }
    .btn-secondary { background: #1f2937; color: var(--text); border: 1px solid #374151; }
    .btn-secondary:hover { background: #374151; }
    .btn-sm { padding: 5px 10px; font-size: 12px; }
    .btn-danger { background: #7f1d1d; }
    .btn-danger:hover { background: #991b1b; }
    input, textarea, select {
      width: 100%;
      background: #0f172a;
      color: var(--text);
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 14px;
      font-family: inherit;
    }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 5px; font-weight: 600; }
    .grid-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .stat-box { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .stat-label { font-size: 12px; color: var(--muted); }
    .stat-val { font-size: 26px; font-weight: 700; margin-top: 4px; }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 12px; }
    .tab {
      background: transparent;
      color: var(--muted);
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 8px 14px;
      cursor: pointer;
      font-weight: 600;
      font-size: 14px;
    }
    .tab.active { background: #1f2937; color: #fff; border-color: #374151; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; }
    .badge { padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; display: inline-block; }
    .badge-queued { background: #1e3a8a; color: #93c5fd; }
    .badge-sent { background: #064e3b; color: #6ee7b7; }
    .badge-failed { background: #7f1d1d; color: #fca5a5; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 800px) { .row { grid-template-columns: 1fr; } }
    .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: #1f2937; color: #fff;
      border: 1px solid var(--accent); padding: 12px 16px; border-radius: 10px; z-index: 999; font-size: 14px;
    }
    .login-wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .login-card { max-width: 400px; width: 100%; }
    .preview-frame { background: #f8fafc; color: #0f172a; border-radius: 10px; padding: 16px; max-height: 520px; overflow: auto; }
    .inbox-item { border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 10px; background: #0f172a; }
  </style>
</head>
<body>
  <div id="loginView" class="login-wrap">
    <div class="card login-card">
      <h2 style="margin:0 0 6px;">Alifeo Outreach Admin</h2>
      <p style="margin:0 0 18px;color:var(--muted);font-size:13px;">suppler@alifeo.com • Brass City of India (Moradabad)</p>
      <label>Admin Password</label>
      <input id="loginPassword" type="password" placeholder="Enter admin password" onkeydown="if(event.key==='Enter')login()" />
      <div style="margin-top:14px;">
        <button class="btn" style="width:100%;justify-content:center;" onclick="login()">Sign In</button>
      </div>
      <p id="loginErr" style="color:var(--red);font-size:13px;margin:10px 0 0;"></p>
    </div>
  </div>

  <div id="appView" class="container hidden">
    <div class="topbar">
      <div>
        <h2 style="margin:0;">Alifeo Supplier Outreach</h2>
        <div style="font-size:13px;color:var(--muted);">Sender: <strong>suppler@alifeo.com</strong> • Synced with <strong>mail.alifeo.com</strong></div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="btn btn-secondary btn-sm" onclick="runDripNow()">▶ Send 1 Drip Now</button>
        <button class="btn btn-secondary btn-sm" onclick="loadAll()">↻ Refresh</button>
        <button class="btn btn-secondary btn-sm" onclick="logout()">Logout</button>
      </div>
    </div>

    <div class="grid-stats">
      <div class="stat-box"><div class="stat-label">Total Leads</div><div id="stTotal" class="stat-val">0</div></div>
      <div class="stat-box"><div class="stat-label">Queued (Pending)</div><div id="stQueued" class="stat-val" style="color:#60a5fa;">0</div></div>
      <div class="stat-box"><div class="stat-label">Sent Today</div><div id="stToday" class="stat-val" style="color:var(--accent);">0</div></div>
      <div class="stat-box"><div class="stat-label">Total Sent</div><div id="stSent" class="stat-val" style="color:var(--green);">0</div></div>
      <div class="stat-box"><div class="stat-label">Incoming Replies</div><div id="stInbox" class="stat-val" style="color:#f472b6;">0</div></div>
    </div>

    <div class="tabs">
      <button class="tab active" data-tab="upload" onclick="switchTab('upload', this)">1. Upload CSV</button>
      <button class="tab" data-tab="leads" onclick="switchTab('leads', this)">2. Leads &amp; Sent Log</button>
      <button class="tab" data-tab="template" onclick="switchTab('template', this)">3. Template, Image &amp; Gemini AI</button>
      <button class="tab" data-tab="inbox" onclick="switchTab('inbox', this)">4. Incoming Replies</button>
      <button class="tab" data-tab="settings" onclick="switchTab('settings', this)">5. Drip Schedule</button>
    </div>

    <!-- TAB 1: UPLOAD CSV -->
    <div id="tab-upload" class="card">
      <h3 style="margin-top:0;">Upload Daily Scraped CSV (<code>results.csv</code>)</h3>
      <p style="color:var(--muted);font-size:13px;">Run your local <code>.\\run-scraper.ps1</code> once a day, then drop the generated CSV here. Invalid/duplicate emails are auto-filtered and queued for gradual drip sending.</p>
      <div class="row">
        <div>
          <label>Select CSV File</label>
          <input type="file" id="csvFile" accept=".csv" onchange="handleCsvFile(this.files[0])" />
        </div>
        <div>
          <label>Batch Label (Optional)</label>
          <input type="text" id="batchName" placeholder="e.g. mumbai-delhi-dec7" />
        </div>
      </div>
      <div id="csvPreviewInfo" style="margin-top:12px;font-size:13px;color:var(--muted);"></div>
      <div style="margin-top:12px;">
        <button id="uploadBtn" class="btn hidden" onclick="uploadParsedLeads()">Upload &amp; Queue Leads</button>
      </div>
    </div>

    <!-- TAB 2: LEADS -->
    <div id="tab-leads" class="card hidden">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;padding:12px;background:#0f172a;border:1px solid var(--border);border-radius:10px;">
        <span style="font-size:13px;font-weight:600;color:var(--accent);">Quick Test Email:</span>
        <input id="testEmail" style="max-width:240px;" placeholder="theyahyaturk@gmail.com" />
        <input id="testBiz" style="max-width:200px;" placeholder="Business Name (optional)" />
        <button class="btn btn-sm" onclick="sendTestEmail()">Send Test Now</button>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <select id="filterStatus" style="max-width:160px;" onchange="loadLeads()">
          <option value="all">All Status</option>
          <option value="queued">Queued</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
        </select>
        <input id="searchLeads" style="max-width:300px;" placeholder="Search business, email, city..." oninput="loadLeads()" />
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>Business</th>
              <th>Email</th>
              <th>Category</th>
              <th>Status</th>
              <th>Sent At</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="leadsBody"></tbody>
        </table>
      </div>
    </div>

    <!-- TAB 3: TEMPLATE & GEMINI -->
    <div id="tab-template" class="card hidden">
      <div class="row">
        <div>
          <h3 style="margin-top:0;">Email Template &amp; Banner Image</h3>
          <label>Subject Line (supports {{business_name}}, {{category}}, {{city}})</label>
          <input id="tplSubject" type="text" oninput="updatePreview()" />
          <div style="margin-top:12px;">
            <label>Banner / Product Image URL (optional)</label>
            <input id="tplBanner" type="text" placeholder="https://alifeo.com/banner.jpg" oninput="updatePreview()" />
          </div>
          <div style="margin-top:12px;">
            <label>HTML Body</label>
            <textarea id="tplBody" rows="11" oninput="updatePreview()"></textarea>
          </div>
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn" onclick="saveTemplate()">Save Template</button>
          </div>
          <hr style="border-color:var(--border);margin:16px 0;" />
          <label>✨ Ask Gemini AI to Rewrite / Improve Pitch</label>
          <div style="display:flex;gap:8px;">
            <input id="aiPrompt" placeholder="e.g. Make it shorter for luxury boutique hotels in Dubai" />
            <button class="btn btn-secondary" onclick="generateWithGemini()">✨ Generate</button>
          </div>
        </div>
        <div>
          <h3 style="margin-top:0;">Live Email Preview</h3>
          <div id="tplPreview" class="preview-frame"></div>
        </div>
      </div>
    </div>

    <!-- TAB 4: INCOMING REPLIES -->
    <div id="tab-inbox" class="card hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;">Incoming Replies to suppler@alifeo.com</h3>
        <button class="btn btn-secondary btn-sm" onclick="loadInbox()">↻ Sync Inbox</button>
      </div>
      <p style="color:var(--muted);font-size:13px;margin-top:0;">Synced live from <code>mail.alifeo.com</code> (<code>MAIL_DB</code>).</p>
      <div id="inboxList"></div>
    </div>

    <!-- TAB 5: DRIP SETTINGS -->
    <div id="tab-settings" class="card hidden">
      <h3 style="margin-top:0;">Daily Auto-Drip Settings (Cloudflare Cron every 10 mins)</h3>
      <div class="row">
        <div>
          <label>Auto-Drip Status</label>
          <select id="setDrip">
            <option value="true">Enabled (Auto-send throughout the day)</option>
            <option value="false">Paused</option>
          </select>
        </div>
        <div>
          <label>Gemini AI Per-Lead Personalization</label>
          <select id="setAi">
            <option value="true">Enabled (Customize pitch per business)</option>
            <option value="false">Disabled (Use exact template)</option>
          </select>
        </div>
        <div>
          <label>Daily Email Limit</label>
          <input id="setLimit" type="number" min="1" max="500" />
        </div>
        <div>
          <label>Gap Between Emails (Minutes)</label>
          <input id="setGap" type="number" min="5" max="240" />
        </div>
      </div>
      <div style="margin-top:16px;">
        <button class="btn" onclick="saveSettings()">Save Schedule Settings</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast hidden"></div>

  <script>
    let parsedCsvRows = [];

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.remove('hidden');
      setTimeout(() => t.classList.add('hidden'), 3500);
    }

    async function api(url, opts = {}) {
      const res = await fetch(url, {
        ...opts,
        headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        document.getElementById('appView').classList.add('hidden');
        document.getElementById('loginView').classList.remove('hidden');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    }

    async function login() {
      const password = document.getElementById('loginPassword').value;
      document.getElementById('loginErr').textContent = '';
      try {
        await api('/api/login', { method: 'POST', body: JSON.stringify({ password }) });
        document.getElementById('loginView').classList.add('hidden');
        document.getElementById('appView').classList.remove('hidden');
        await loadAll();
      } catch (e) {
        document.getElementById('loginErr').textContent = e.message;
      }
    }

    async function logout() {
      await fetch('/api/logout', { method: 'POST' });
      location.reload();
    }

    function switchTab(name, btn) {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      ['upload', 'leads', 'template', 'inbox', 'settings'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== name);
      });
      if (name === 'leads') loadLeads();
      if (name === 'inbox') loadInbox();
    }

    async function loadAll() {
      try {
        const stats = await api('/api/stats');
        document.getElementById('stTotal').textContent = stats.total;
        document.getElementById('stQueued').textContent = stats.queued;
        document.getElementById('stToday').textContent = stats.sentToday + ' / ' + (stats.settings.daily_limit || 35);
        document.getElementById('stSent').textContent = stats.sent;
        document.getElementById('stInbox').textContent = stats.inboxCount;

        document.getElementById('setDrip').value = stats.settings.drip_enabled || 'true';
        document.getElementById('setAi').value = stats.settings.ai_personalize || 'true';
        document.getElementById('setLimit').value = stats.settings.daily_limit || '35';
        document.getElementById('setGap').value = stats.settings.gap_minutes || '15';

        const tplRes = await api('/api/templates');
        document.getElementById('tplSubject').value = tplRes.template.subject || '';
        document.getElementById('tplBanner').value = tplRes.template.banner_image_url || '';
        document.getElementById('tplBody').value = tplRes.template.html_body || '';
        updatePreview();
        await loadLeads();
        await loadInbox();
      } catch (e) {}
    }

    function parseCsvText(text) {
      const rows = [];
      let cur = '', inQuotes = false, row = [];
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
          if (inQuotes && text[i + 1] === '"') { cur += '"'; i++; }
          else inQuotes = !inQuotes;
        } else if (c === ',' && !inQuotes) {
          row.push(cur); cur = '';
        } else if ((c === '\\n' || c === '\\r') && !inQuotes) {
          if (c === '\\r' && text[i + 1] === '\\n') i++;
          row.push(cur); rows.push(row); row = []; cur = '';
        } else {
          cur += c;
        }
      }
      if (cur || row.length) { row.push(cur); rows.push(row); }
      if (rows.length < 2) return [];
      const headers = rows[0].map(h => h.replace(/^\\uFEFF/, '').trim().toLowerCase());
      return rows.slice(1).map(r => {
        const obj = {};
        headers.forEach((h, idx) => obj[h] = (r[idx] || '').trim());
        return obj;
      });
    }

    function handleCsvFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        parsedCsvRows = parseCsvText(String(reader.result || ''));
        const withEmails = parsedCsvRows.filter(r => (r.emails || r.email || '').includes('@'));
        document.getElementById('csvPreviewInfo').innerHTML =
          'Parsed <strong>' + parsedCsvRows.length + '</strong> rows (<strong>' + withEmails.length + '</strong> have email candidates). Ready to upload.';
        document.getElementById('uploadBtn').classList.toggle('hidden', parsedCsvRows.length === 0);
      };
      reader.readAsText(file);
    }

    async function uploadParsedLeads() {
      const batchName = document.getElementById('batchName').value.trim();
      const res = await api('/api/leads/upload', {
        method: 'POST',
        body: JSON.stringify({ leads: parsedCsvRows, batchName }),
      });
      showToast('Queued ' + res.inserted + ' new leads (' + res.skipped + ' skipped/duplicates)');
      parsedCsvRows = [];
      document.getElementById('csvFile').value = '';
      document.getElementById('uploadBtn').classList.add('hidden');
      await loadAll();
    }

    async function loadLeads() {
      const status = document.getElementById('filterStatus').value;
      const q = document.getElementById('searchLeads').value;
      const res = await api('/api/leads?status=' + encodeURIComponent(status) + '&q=' + encodeURIComponent(q));
      const tbody = document.getElementById('leadsBody');
      tbody.innerHTML = (res.leads || []).map(l => \`
        <tr>
          <td><strong>\${esc(l.business_name)}</strong><div style="font-size:11px;color:var(--muted);">\${esc(l.address)}</div></td>
          <td>\${esc(l.email)}</td>
          <td>\${esc(l.category)}</td>
          <td><span class="badge badge-\${l.status}">\${l.status}</span>\${l.error_msg ? '<div style="font-size:11px;color:#fca5a5;">'+esc(l.error_msg)+'</div>' : ''}</td>
          <td style="font-size:12px;color:var(--muted);">\${l.sent_at ? l.sent_at.slice(0,16).replace('T',' ') : '-'}</td>
          <td>
            \${l.status !== 'sent' ? '<button class="btn btn-sm" onclick="sendOne(\\''+l.id+'\\')">Send</button>' : ''}
            <button class="btn btn-danger btn-sm" onclick="delLead(\\''+l.id+'\\')">✕</button>
          </td>
        </tr>
      \`).join('') || '<tr><td colspan="6" style="color:var(--muted);">No leads yet. Upload your CSV in Tab 1.</td></tr>';
    }

    async function sendOne(id) {
      showToast('Sending...');
      await api('/api/leads/' + id + '/send', { method: 'POST' });
      showToast('Email sent!');
      await loadAll();
    }

    async function sendTestEmail() {
      const email = document.getElementById('testEmail').value.trim();
      const business_name = document.getElementById('testBiz').value.trim();
      if (!email) return showToast('Enter a test email address');
      showToast('Sending test email...');
      await api('/api/test-email', {
        method: 'POST',
        body: JSON.stringify({ email, business_name }),
      });
      showToast('Test email sent to ' + email + '! Check Inbox/Spam.');
    }

    async function delLead(id) {
      await api('/api/leads/' + id, { method: 'DELETE' });
      await loadLeads();
    }

    function updatePreview() {
      const subj = document.getElementById('tplSubject').value
        .replace(/\\{\\{\\s*business_name\\s*\\}\\}/g, 'Aura Brass Decor')
        .replace(/\\{\\{\\s*category\\s*\\}\\}/g, 'Home Decor Store')
        .replace(/\\{\\{\\s*city\\s*\\}\\}/g, 'Mumbai');
      const banner = document.getElementById('tplBanner').value.trim();
      const body = document.getElementById('tplBody').value
        .replace(/\\{\\{\\s*business_name\\s*\\}\\}/g, 'Aura Brass Decor')
        .replace(/\\{\\{\\s*category\\s*\\}\\}/g, 'Home Decor Store')
        .replace(/\\{\\{\\s*city\\s*\\}\\}/g, 'Mumbai');
      document.getElementById('tplPreview').innerHTML =
        '<div style="font-size:12px;color:#64748b;margin-bottom:10px;"><strong>Subject:</strong> ' + esc(subj) + '</div>' +
        (banner ? '<img src="' + esc(banner) + '" style="width:100%;border-radius:8px;margin-bottom:14px;" />' : '') +
        body;
    }

    async function saveTemplate() {
      await api('/api/templates', {
        method: 'POST',
        body: JSON.stringify({
          subject: document.getElementById('tplSubject').value,
          banner_image_url: document.getElementById('tplBanner').value.trim(),
          html_body: document.getElementById('tplBody').value,
        }),
      });
      showToast('Template saved!');
    }

    async function generateWithGemini() {
      const prompt = document.getElementById('aiPrompt').value.trim();
      if (!prompt) return showToast('Enter a prompt for Gemini AI');
      showToast('Generating with Gemini...');
      const res = await api('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          prompt,
          subject: document.getElementById('tplSubject').value,
          html_body: document.getElementById('tplBody').value,
        }),
      });
      document.getElementById('tplSubject').value = res.subject;
      document.getElementById('tplBody').value = res.html_body;
      updatePreview();
      showToast('Updated with Gemini AI! Click Save Template to keep it.');
    }

    async function loadInbox() {
      const res = await api('/api/inbox');
      const list = document.getElementById('inboxList');
      const emails = res.emails || [];
      if (emails.length === 0) {
        list.innerHTML = '<div style="color:var(--muted);">No incoming replies to suppler@alifeo.com yet.</div>';
        return;
      }
      list.innerHTML = emails.map((m, idx) => {
        let bodyPreview = (m.text_body || m.snippet || '').trim();
        if (!bodyPreview && m.html_body) {
          const tmp = document.createElement('div');
          tmp.innerHTML = m.html_body;
          tmp.querySelectorAll('style,script').forEach(el => el.remove());
          bodyPreview = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
        }
        return \`
        <div class="inbox-item">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div><strong>\${esc(m.sender_name || m.sender)}</strong> &lt;\${esc(m.sender)}&gt;</div>
            <div style="font-size:12px;color:var(--muted);">\${esc((m.created_at || '').slice(0,16).replace('T',' '))}</div>
          </div>
          <div style="font-weight:600;margin:6px 0;color:#fbbf24;">\${esc(m.subject)}</div>
          <div style="font-size:13px;color:#cbd5e1;white-space:pre-wrap;">\${esc(bodyPreview || '(Empty message body)')}</div>
          <div style="margin-top:10px;display:flex;gap:8px;">
            <input id="replyTxt_\${idx}" placeholder="Write quick reply..." />
            <button class="btn btn-sm" onclick="sendReply(\${idx}, '\${esc(m.sender)}', 'Re: \${esc(m.subject)}', '\${esc(m.thread_id || '')}')">Reply</button>
          </div>
        </div>
      \`;
      }).join('');
    }

    async function sendReply(idx, to, subject, threadId) {
      const text = document.getElementById('replyTxt_' + idx).value.trim();
      if (!text) return;
      await api('/api/inbox/reply', {
        method: 'POST',
        body: JSON.stringify({ to, subject, threadId, html: '<p>' + esc(text).replace(/\\n/g, '<br/>') + '</p>' }),
      });
      document.getElementById('replyTxt_' + idx).value = '';
      showToast('Reply sent from suppler@alifeo.com!');
    }

    async function saveSettings() {
      await api('/api/settings', {
        method: 'POST',
        body: JSON.stringify({
          drip_enabled: document.getElementById('setDrip').value,
          ai_personalize: document.getElementById('setAi').value,
          daily_limit: document.getElementById('setLimit').value,
          gap_minutes: document.getElementById('setGap').value,
        }),
      });
      showToast('Drip schedule saved!');
      await loadAll();
    }

    async function runDripNow() {
      const res = await api('/api/drip/run', { method: 'POST' });
      showToast(res.ran ? ('Drip sent to ' + res.sentTo) : ('Skipped: ' + res.reason));
      await loadAll();
    }

    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    (async () => {
      try {
        await api('/api/me');
        document.getElementById('loginView').classList.add('hidden');
        document.getElementById('appView').classList.remove('hidden');
        await loadAll();
      } catch {}
    })();
  </script>
</body>
</html>`;
}
