/* ========================================================
   FuturePath AI — Frontend JavaScript
   Handles: API calls, response parsing, card rendering,
            history loading, error management, UI state
   ======================================================== */

const API_BASE = 'http://localhost:8080/api';

// ── UI State Manager ──────────────────────────────────────
const UI = {
  // Elements
  input:       () => document.getElementById('decisionInput'),
  predictBtn:  () => document.getElementById('predictBtn'),
  btnText:     () => document.getElementById('btnText'),
  btnSpinner:  () => document.getElementById('btnSpinner'),
  loading:     () => document.getElementById('loadingState'),
  results:     () => document.getElementById('resultsSection'),
  pathsGrid:   () => document.getElementById('pathsGrid'),
  recBestPath: () => document.getElementById('recBestPath'),
  recReason:   () => document.getElementById('recReason'),
  errorState:  () => document.getElementById('errorState'),
  errorMsg:    () => document.getElementById('errorMessage'),
  historyList: () => document.getElementById('historyList'),
  historyEmpty:() => document.getElementById('historyEmpty'),

  showLoading() {
    this.loading().classList.add('active');
    this.results().classList.remove('active');
    this.errorState().classList.remove('active');
    this.predictBtn().disabled = true;
    this.btnText().textContent = 'Analyzing…';
    this.btnSpinner().style.display = 'block';
  },

  hideLoading() {
    this.loading().classList.remove('active');
    this.predictBtn().disabled = false;
    this.btnText().textContent = 'Predict My Future';
    this.btnSpinner().style.display = 'none';
  },

  showResults() {
    this.results().classList.add('active');
    this.results().scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  showError(message) {
    this.errorState().classList.add('active');
    this.errorMsg().textContent = message;
    this.errorState().scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  hideError() {
    this.errorState().classList.remove('active');
  },
};

// ── Risk Level Helpers ────────────────────────────────────
function getRiskClass(riskLevel = '') {
  const level = riskLevel.toLowerCase();
  if (level === 'low')    return 'low';
  if (level === 'high')   return 'high';
  return 'medium';
}

function getRiskIcon(riskLevel = '') {
  const level = riskLevel.toLowerCase();
  if (level === 'low')    return '🟢';
  if (level === 'high')   return '🔴';
  return '🟡';
}

// ── Build a single path card ──────────────────────────────
function buildPathCard(path, index) {
  const riskClass = getRiskClass(path.riskLevel);
  const riskIcon  = getRiskIcon(path.riskLevel);

  const prosHTML = (path.pros || [])
    .map(p => `<li>${escapeHTML(p)}</li>`)
    .join('');

  const consHTML = (path.cons || [])
    .map(c => `<li>${escapeHTML(c)}</li>`)
    .join('');

  return `
    <article class="path-card" aria-label="Path ${index + 1}: ${escapeHTML(path.title)}">
      <div class="path-number">Path ${index + 1} of 3</div>
      <div class="path-title">${escapeHTML(path.title)}</div>

      <div class="path-meta">
        <span class="risk-badge ${riskClass}">
          ${riskIcon} ${escapeHTML(path.riskLevel || 'Medium')} Risk
        </span>
        ${path.timeframe ? `<span class="timeframe-badge">⏱ ${escapeHTML(path.timeframe)}</span>` : ''}
      </div>

      <p class="path-description">${escapeHTML(path.description || '')}</p>

      <div class="pros-cons">
        <div class="pros-list">
          <h4>✦ Pros</h4>
          <ul>${prosHTML}</ul>
        </div>
        <div class="cons-list">
          <h4>✦ Cons</h4>
          <ul>${consHTML}</ul>
        </div>
      </div>
    </article>
  `;
}

// ── Render AI response into the UI ───────────────────────
function renderResults(data) {
  const grid = UI.pathsGrid();
  grid.innerHTML = '';

  const paths = data.paths || [];

  if (paths.length === 0) {
    grid.innerHTML = `
      <div style="color:var(--text-muted);padding:20px;grid-column:1/-1;">
        No paths were generated. Please try a different input.
      </div>`;
  } else {
    paths.forEach((path, i) => {
      grid.insertAdjacentHTML('beforeend', buildPathCard(path, i));
    });
  }

  // Render recommendation
  const rec = data.recommendation || {};
  UI.recBestPath().textContent = rec.bestPath || '—';
  UI.recReason().textContent   = rec.reason   || '';

  UI.showResults();
}

// ── Main: Predict Future ──────────────────────────────────
async function predictFuture() {
  const userInput = UI.input().value.trim();

  // Validate
  if (!userInput) {
    UI.input().focus();
    UI.showError('Please enter a decision or situation before clicking Predict.');
    return;
  }

  if (userInput.length < 10) {
    UI.showError('Please describe your decision in more detail (at least 10 characters).');
    return;
  }

  UI.hideError();
  UI.showLoading();

  try {
    const response = await fetch(`${API_BASE}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInput }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Server error (${response.status}): ${errText}`);
    }

    // The backend returns the AI JSON directly as the body
    let data;
    const raw = await response.text();

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error('The AI returned an unexpected format. Please try again.');
    }

    // Check for API-level error inside the JSON
    if (data.error) {
      throw new Error(data.message || 'AI API error. Check your API key in application.properties.');
    }

    renderResults(data);
    loadHistory(); // Refresh history after new prediction

  } catch (error) {
    console.error('Prediction error:', error);
    UI.showError(error.message || 'An unexpected error occurred. Check the console for details.');
  } finally {
    UI.hideLoading();
  }
}

// ── Load History ──────────────────────────────────────────
async function loadHistory() {
  try {
    const response = await fetch(`${API_BASE}/history`);
    if (!response.ok) return;

    const items = await response.json();
    renderHistory(items);
  } catch {
    // Silently fail — history is non-critical
    console.warn('Could not load history from backend.');
  }
}

function renderHistory(items) {
  const list  = UI.historyList();
  const empty = UI.historyEmpty();

  if (!items || items.length === 0) {
    if (empty) empty.style.display = 'block';
    return;
  }

  if (empty) empty.style.display = 'none';

  // Remove old history items (keep the empty placeholder)
  list.querySelectorAll('.history-item').forEach(el => el.remove());

  items.slice(0, 10).forEach(item => {
    const date = item.createdAt
      ? new Date(item.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        })
      : 'Unknown date';

    const div = document.createElement('div');
    div.className = 'history-item';
    div.setAttribute('role', 'button');
    div.setAttribute('tabindex', '0');
    div.setAttribute('aria-label', `Past decision: ${item.userInput}`);
    div.innerHTML = `
      <div class="history-item-icon">🕐</div>
      <div class="history-item-content">
        <div class="history-item-text">${escapeHTML(item.userInput)}</div>
        <div class="history-item-date">${date}</div>
      </div>
      <span class="history-item-arrow">→</span>
    `;

    // Click to restore this decision
    div.addEventListener('click', () => restoreHistoryItem(item));
    div.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') restoreHistoryItem(item);
    });

    list.appendChild(div);
  });
}

function restoreHistoryItem(item) {
  UI.input().value = item.userInput;
  UI.hideError();

  if (item.aiResponse) {
    try {
      const data = JSON.parse(item.aiResponse);
      if (!data.error) {
        renderResults(data);
        return;
      }
    } catch { /* fall through */ }
  }

  // Re-fetch if response not available
  predictFuture();
}

// ── Quick Example Chips ───────────────────────────────────
const EXAMPLES = {
  ex1: 'Should I quit my current job and switch careers to software engineering? I have basic coding skills and 6 months of savings.',
  ex2: 'I have a job offer abroad that pays 3x my current salary but requires relocating away from my family. Should I take it?',
  ex3: 'Should I pursue a Master\'s degree in Data Science full-time next year? I\'m 25, single, and have some student loan debt.',
  ex4: 'I want to quit my 9-to-5 and start my own e-commerce business selling handmade products. Should I take the leap?',
};

function fillExample(btn) {
  const text = EXAMPLES[btn.id];
  if (text) {
    UI.input().value = text;
    UI.input().focus();
    UI.hideError();
  }
}

// ── Utility: Escape HTML ──────────────────────────────────
function escapeHTML(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Allow Enter key to trigger prediction ─────────────────
document.addEventListener('DOMContentLoaded', () => {
  UI.input().addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      predictFuture();
    }
  });

  // Load history on page load
  loadHistory();

  console.log('%c🔮 FuturePath AI Frontend Loaded', 'color:#6366f1;font-weight:bold;font-size:14px;');
  console.log('%cBackend should be running at: http://localhost:8080', 'color:#06b6d4;');
});
