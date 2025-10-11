// Basic SPA tab routing and interactions
const screens = ['home','map','report','tickets','admin'];
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function setActive(tab) {
  $$('.tab, .fab').forEach(b => b.classList.remove('active'));
  $$(`.tab[data-tab="${tab}"], .fab[data-tab="${tab}"]`).forEach(b => b.classList.add('active'));
  screens.forEach(id => {
    const el = document.getElementById(id);
    el.classList.toggle('hidden', id !== tab);
  });
}

function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime())/1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s/60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m/60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h/24); return `${d}d ago`;
}

function renderCategories(selectEl) {
  selectEl.innerHTML = CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
}

function renderIssueCard(issue) {
  const category = CATEGORIES.find(c => c.id === issue.category_id);
  return `
  <div class="card" data-id="${issue.id}">
    <div style="font-size:22px">${category?.icon ?? '📌'}</div>
    <div style="flex:1">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
        <div class="badge">${category?.name ?? 'General'}</div>
        <div class="status ${issue.status === 'resolved' ? 'resolved':''}">${issue.status}</div>
      </div>
      <div style="margin:6px 0; font-weight:600">${issue.description}</div>
      <div style="font-size:12px; color:#475569;">${issue.address} • ${timeAgo(issue.created_at)}</div>
      <div style="display:flex; gap:8px; margin-top:8px;">
        <button class="btn btn-sm" data-action="timeline">View</button>
        <button class="btn btn-sm" data-action="upvote">👍 ${issue.upvotes}</button>
        <button class="btn btn-sm" data-action="assign">Assign</button>
      </div>
    </div>
  </div>`;
}

function renderList() {
  $('#issueList').innerHTML = MOCK_ISSUES.map(renderIssueCard).join('');
  attachCardHandlers('#issueList');
}

function attachCardHandlers(containerSel) {
  $$(containerSel + ' .card').forEach(card => {
    card.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = card.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      if (action === 'timeline') openTicket(id);
      if (action === 'upvote') upvoteIssue(id, card);
      if (action === 'assign') fakeAssign(id);
      e.stopPropagation();
    });
  });
}

function openTicket(id) {
  const issue = MOCK_ISSUES.find(i => i.id === id);
  if (!issue) return;
  $('#ticketTitle').textContent = `${issue.ticket_code} • ${issue.description}`;
  $('#ticketTimeline').innerHTML = issue.events.map(ev => `
    <div class="item"><span class="dot"></span> <div><div style="font-weight:600">${ev.state}</div><div style="font-size:12px;color:#475569">${ev.message} • ${timeAgo(ev.at)}</div></div></div>
  `).join('');
  $('#ticketDialog').showModal();
}

function upvoteIssue(id, cardEl) {
  const issue = MOCK_ISSUES.find(i => i.id === id);
  if (!issue) return;
  issue.upvotes += 1;
  const btn = cardEl.querySelector('button[data-action="upvote"]');
  btn.textContent = `👍 ${issue.upvotes}`;
}

function fakeAssign(id) {
  const issue = MOCK_ISSUES.find(i => i.id === id);
  if (!issue) return;
  if (issue.status === 'resolved') return;
  if (issue.status === 'received') {
    issue.status = 'assigned';
    issue.events.push({ state:'assigned', message:'Assigned to worker #101', at:new Date().toISOString() });
  } else if (issue.status === 'assigned') {
    issue.status = 'in_progress';
    issue.events.push({ state:'in_progress', message:'Work started', at:new Date().toISOString() });
  } else if (issue.status === 'in_progress') {
    issue.status = 'resolved';
    issue.events.push({ state:'resolved', message:'Issue resolved', at:new Date().toISOString() });
  }
  renderList();
  renderAdmin();
}

function renderMap() {
  const container = $('.map-placeholder');
  container.innerHTML = '';
  const list = document.createElement('div');
  list.style.display = 'grid';
  list.style.gap = '8px';
  const cat = $('#filterCategory').value;
  const status = $('#filterStatus').value;
  const filtered = MOCK_ISSUES.filter(i => (!cat || i.category_id === Number(cat)) && (!status || i.status === status));
  filtered.forEach(i => {
    const c = CATEGORIES.find(c => c.id === i.category_id);
    const row = document.createElement('div');
    row.className = 'card';
    row.innerHTML = `<div style="font-size:22px">${c?.icon ?? '📌'}</div><div style="flex:1"><div style="font-weight:600">${i.description}</div><div style="font-size:12px;color:#475569;">${i.address} (${i.location.lat.toFixed(3)}, ${i.location.lng.toFixed(3)})</div></div>`;
    row.addEventListener('click', () => openTicket(i.id));
    list.appendChild(row);
  });
  container.appendChild(list);
}

function renderMyTickets() {
  const mine = MOCK_ISSUES.filter(i => i.reporter_id === MOCK_USER.id || i.upvotes > 0); // simple demo
  $('#myTickets').innerHTML = mine.map(renderIssueCard).join('');
  attachCardHandlers('#myTickets');
}

function renderAdmin() {
  $('#adminGrid').innerHTML = MOCK_ISSUES.map(i => {
    const c = CATEGORIES.find(c => c.id === i.category_id);
    return `
      <div class="card">
        <div style="font-size:22px">${c?.icon ?? '📌'}</div>
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
            <div class="badge">${c?.name}</div>
            <div class="status ${i.status==='resolved' ? 'resolved':''}">${i.status}</div>
          </div>
          <div style="margin:6px 0; font-weight:600">${i.description}</div>
          <div style="font-size:12px; color:#475569;">${i.ticket_code} • Priority ${i.priority} • 👍 ${i.upvotes}</div>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="btn" data-id="${i.id}" data-admin-action="advance">Advance Status</button>
            <button class="btn" data-id="${i.id}" data-admin-action="notify">Notify</button>
            <button class="btn" data-id="${i.id}" data-admin-action="export">Export</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  $('#adminGrid').querySelectorAll('button[data-admin-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-admin-action');
      if (action === 'advance') fakeAssign(id);
      if (action === 'notify') alert('Push notification sent (demo)');
      if (action === 'export') exportCSV();
    });
  });
}

function exportCSV() {
  const headers = ['ticket_code','category','description','status','priority','lat','lng','upvotes'];
  const rows = MOCK_ISSUES.map(i => {
    const c = CATEGORIES.find(c => c.id === i.category_id)?.name ?? '';
    return [i.ticket_code, c, JSON.stringify(i.description), i.status, i.priority, i.location.lat, i.location.lng, i.upvotes].join(',');
  });
  const blob = new Blob([[headers.join(',')].concat(rows).join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'issues.csv'; a.click();
  URL.revokeObjectURL(url);
}

function initReportForm() {
  renderCategories($('#category'));
  $('#reportForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const cat = Number($('#category').value);
    const desc = $('#description').value.trim();
    const loc = $('#location').value.trim();

    const { lat, lng } = (function parseLocation() {
      const m = loc.match(/(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/);
      if (m) return { lat: Number(m[1]), lng: Number(m[2]) };
      return { lat: 22.804 + Math.random()*0.01, lng: 86.202 + Math.random()*0.01 };
    })();

    const issue = {
      id: 'i-' + Math.random().toString(36).slice(2, 9),
      ticket_code: nextTicketCode(),
      category_id: cat,
      description: desc || 'No description',
      status: 'received',
      priority: Math.ceil(Math.random()*3),
      upvotes: 0,
      address: 'Auto location',
      location: { lat, lng },
      created_at: new Date().toISOString(),
      events: [ { state:'received', message:'Report received', at:new Date().toISOString() } ]
    };
    MOCK_ISSUES = [issue, ...MOCK_ISSUES];

    $('#description').value = '';
    $('#location').value = '';
    $('#media').value = '';

    renderList();
    renderMap();
    renderMyTickets();

    openTicket(issue.id);
    setActive('home');
  });
}

function initFilters() {
  renderCategories($('#filterCategory'));
  $('#filterCategory').insertAdjacentHTML('afterbegin', '<option value="">All Categories</option>');
  $('#filterCategory').addEventListener('change', renderMap);
  $('#filterStatus').addEventListener('change', renderMap);
}

function initTabs() {
  $$('.tab, .fab').forEach(btn => {
    btn.addEventListener('click', () => setActive(btn.getAttribute('data-tab')));
  });
  $('#closeDialog').addEventListener('click', () => $('#ticketDialog').close());
}

function init() {
  initTabs();
  initReportForm();
  initFilters();
  renderList();
  renderMap();
  renderMyTickets();
  renderAdmin();
}

window.addEventListener('DOMContentLoaded', init);
