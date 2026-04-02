const API = '/api/vocabulary';

let allWords = [];
let practiceVocabId = null;

// --- Fetch & Render ---
async function loadStats() {
  const res = await fetch(`${API}/stats/summary`);
  const s = await res.json();
  document.getElementById('stat-total').textContent = s.total;
  document.getElementById('stat-new').textContent = s.new;
  document.getElementById('stat-learning').textContent = s.learning;
  document.getElementById('stat-mastered').textContent = s.mastered;
  document.getElementById('stat-avg').textContent = s.averageProgress + '%';
}

async function loadWords() {
  const search   = document.getElementById('search').value;
  const language = document.getElementById('filter-language').value;
  const status   = document.getElementById('filter-status').value;

  const params = new URLSearchParams();
  if (search)   params.set('search', search);
  if (language) params.set('language', language);
  if (status)   params.set('status', status);

  const res = await fetch(`${API}?${params}`);
  allWords = await res.json();
  renderWords(allWords);
  populateLanguageFilter(allWords);
}

function populateLanguageFilter(words) {
  const sel = document.getElementById('filter-language');
  const current = sel.value;
  const langs = [...new Set(words.map(w => w.language))];
  sel.innerHTML = '<option value="">All Languages</option>' +
    langs.map(l => `<option value="${l}" ${l === current ? 'selected' : ''}>${l}</option>`).join('');
}

function renderWords(words) {
  const list = document.getElementById('word-list');
  if (!words.length) {
    list.innerHTML = '<p style="text-align:center;color:#a0aec0;padding:30px">No words yet. Add one above!</p>';
    return;
  }
  list.innerHTML = words.map(w => `
    <div class="word-card ${w.status}">
      <div class="word-header">
        <span class="word-title">${escHtml(w.word)}</span>
        <span class="word-lang">${escHtml(w.language)}</span>
      </div>
      ${w.description ? `<p class="word-desc">${escHtml(w.description)}</p>` : ''}
      <div class="progress-bar-wrap">
        <div class="progress-bar ${w.status}" style="width:${w.progress}%"></div>
      </div>
      <div class="word-meta">
        <span class="status-badge ${w.status}">${w.status}</span>
        <span>${w.progress}% progress</span>
      </div>
      <div class="word-actions">
        <button onclick="openPractice(${w.id}, '${escHtml(w.word)}')">Practice</button>
        <button class="danger" onclick="deleteWord(${w.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

// --- Add Word ---
document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const word        = document.getElementById('word').value.trim();
  const language    = document.getElementById('language').value.trim();
  const description = document.getElementById('description').value.trim();

  await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word, language, description })
  });

  e.target.reset();
  refresh();
});

// --- Delete ---
async function deleteWord(id) {
  if (!confirm('Delete this word?')) return;
  await fetch(`${API}/${id}`, { method: 'DELETE' });
  refresh();
}

// --- Practice Modal ---
function openPractice(id, word) {
  practiceVocabId = id;
  document.getElementById('modal-word').textContent = word;
  document.getElementById('modal-score').value = '';
  document.getElementById('modal-note').value = '';
  document.getElementById('modal').classList.remove('hidden');
}

document.getElementById('modal-cancel').addEventListener('click', () => {
  document.getElementById('modal').classList.add('hidden');
});

document.getElementById('modal-submit').addEventListener('click', async () => {
  const score = parseInt(document.getElementById('modal-score').value);
  const note  = document.getElementById('modal-note').value.trim();
  if (isNaN(score) || score < 0 || score > 100) {
    alert('Enter a score between 0 and 100');
    return;
  }
  await fetch(`${API}/${practiceVocabId}/log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score, note })
  });
  document.getElementById('modal').classList.add('hidden');
  refresh();
});

// --- Filters ---
['search', 'filter-language', 'filter-status'].forEach(id => {
  document.getElementById(id).addEventListener('input', loadWords);
});

// --- Helpers ---
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function refresh() {
  loadStats();
  loadWords();
}

// Init
refresh();
