// Global state
let isAuthenticated = false;
const demoBudgetTotal = 15000;
let basicAnswerValue = null; // for Advanced Calculator

// Utility
function formatCurrency(amount, currency = 'USD') {
  const symbol = currency === 'USD' ? '$' : currency + ' ';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  } catch {
    return `${symbol}${Number(amount).toFixed(2)}`;
  }
}

function setActiveNav(view) {
  const navDashboard = document.getElementById('navDashboard');
  const navCalculator = document.getElementById('navCalculator');
  const activeCls = 'border-yellow-400 text-gray-900 font-semibold';
  const inactiveCls = 'border-transparent text-gray-600';
  [navDashboard, navCalculator].forEach((el) => {
    el.classList.remove('border-yellow-400', 'text-gray-900', 'font-semibold');
    el.classList.add('border-transparent', 'text-gray-600');
  });
  if (view === 'dashboard') {
    navDashboard.classList.remove('border-transparent', 'text-gray-600');
    navDashboard.classList.add('border-yellow-400', 'text-gray-900', 'font-semibold');
  } else if (view === 'calculator') {
    navCalculator.classList.remove('border-transparent', 'text-gray-600');
    navCalculator.classList.add('border-yellow-400', 'text-gray-900', 'font-semibold');
  }
}

function showView(view) {
  const loginView = document.getElementById('loginView');
  const dashboardView = document.getElementById('dashboardView');
  const calculatorView = document.getElementById('calculatorView');

  loginView.classList.add('hidden');
  dashboardView.classList.add('hidden');
  calculatorView.classList.add('hidden');

  if (view === 'login') {
    loginView.classList.remove('hidden');
    setActiveNav(null);
  } else if (view === 'dashboard') {
    dashboardView.classList.remove('hidden');
    setActiveNav('dashboard');
  } else if (view === 'calculator') {
    calculatorView.classList.remove('hidden');
    setActiveNav('calculator');
  }
}

// Login
async function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const errorEl = document.getElementById('loginError');
  errorEl.classList.add('hidden');

  try {
    const res = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message || 'Login failed');

    isAuthenticated = true;
    showView('dashboard');
    await refreshExpenses();
  } catch (e) {
    errorEl.textContent = 'Invalid credentials. Try Demo / Demo123.';
    errorEl.classList.remove('hidden');
  }
}

// Expenses
async function refreshExpenses() {
  const res = await fetch('/expenses');
  const data = await res.json();
  const expenses = data.data || [];
  renderExpensesAndTotals(expenses);
}

function renderExpensesAndTotals(expenses) {
  const tbody = document.getElementById('expensesTbody');
  tbody.innerHTML = '';
  let total = 0;

  expenses.forEach((expense) => {
    total += Number(expense.amount) || 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="px-4 py-2 whitespace-nowrap">${expense.title}</td>
      <td class="px-4 py-2 whitespace-nowrap">${expense.category}</td>
      <td class="px-4 py-2 whitespace-nowrap">${formatCurrency(expense.amount, 'USD')}</td>
      <td class="px-4 py-2 whitespace-nowrap">${expense.currency}</td>
      <td class="px-4 py-2 whitespace-nowrap">
        <button class="text-red-600 hover:underline" data-action="delete-expense" data-id="${expense.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById('totalSpentValue').textContent = formatCurrency(total, 'USD');
  const remaining = Math.max(0, demoBudgetTotal - total);
  document.getElementById('remainingBudgetValue').textContent = formatCurrency(remaining, 'USD');
}

async function addExpense() {
  const title = document.getElementById('expenseTitle').value.trim();
  const amountStr = document.getElementById('expenseAmount').value;
  const category = document.getElementById('expenseCategory').value;
  const currency = document.getElementById('expenseCurrency').value;
  const errorEl = document.getElementById('expenseError');

  const amount = Number(amountStr);
  if (!title || !Number.isFinite(amount)) {
    errorEl.classList.remove('hidden');
    return;
  }
  errorEl.classList.add('hidden');

  await fetch('/expense', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, amount, category, currency }),
  });

  document.getElementById('expenseTitle').value = '';
  document.getElementById('expenseAmount').value = '';
  await refreshExpenses();
}

async function clearAllExpenses() {
  const res = await fetch('/expenses');
  const data = await res.json();
  const expenses = data.data || [];
  await Promise.all(
    expenses.map((e) => fetch(`/expense/${encodeURIComponent(e.id)}`, { method: 'DELETE' }))
  );
  await refreshExpenses();
}

function setupExpenseTableDelegation() {
  const tbody = document.getElementById('expensesTbody');
  tbody.addEventListener('click', async (e) => {
    const target = e.target;
    if (target && target.dataset && target.dataset.action === 'delete-expense') {
      const id = target.dataset.id;
      await fetch(`/expense/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refreshExpenses();
    }
  });
}

// Quick Chat (AI-like)
const exbotReplies = [
  'Hi! I can help track your spending. Try adding an expense.',
  'Tip: Keep your budget in mind. The default is $15,000.',
  'You can delete expenses any time from the table.',
  'Need math? Use the Quick Calculator on the right.',
  'Currency conversions are demoed in the Calculator tab.',
];

function appendChatMessage(role, text) {
  const wrap = document.createElement('div');
  const base = 'px-3 py-2 rounded-lg inline-block max-w-[80%]';
  if (role === 'exbot') {
    wrap.className = 'flex';
    wrap.innerHTML = `<div class="${base} bg-yellow-100 text-gray-800">${text}</div>`;
  } else {
    wrap.className = 'flex justify-end';
    wrap.innerHTML = `<div class="${base} bg-gray-900 text-white">${text}</div>`;
  }
  const box = document.getElementById('chatMessages');
  box.appendChild(wrap);
  box.scrollTop = box.scrollHeight;
}

function getExbotReply(userText) {
  const text = userText.toLowerCase();
  if (text.includes('hello') || text.includes('hi')) return 'Hello! How can I assist today?';
  if (text.includes('budget')) return 'Your demo budget is $15,000. Keep spending on track!';
  if (text.includes('sum') || text.includes('total')) return 'The Total Spent updates as you add expenses.';
  if (text.includes('convert')) return 'Open the Calculator tab to convert with demo rates.';
  return exbotReplies[Math.floor(Math.random() * exbotReplies.length)];
}

function setupChat() {
  appendChatMessage('exbot', 'Welcome! Ask me anything about your expenses.');
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  async function send() {
    const text = input.value.trim();
    if (!text) return;
    appendChatMessage('user', text);
    input.value = '';
    setTimeout(() => appendChatMessage('exbot', getExbotReply(text)), 400);
  }
  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send();
  });
}

// Quick Calculator
function compute(op, a, b) {
  if (op === 'add') return a + b;
  if (op === 'sub') return a - b;
  if (op === 'mul') return a * b;
  if (op === 'div') return b === 0 ? Infinity : a / b;
  return NaN;
}

function setupQuickCalculator() {
  const aEl = document.getElementById('qcA');
  const bEl = document.getElementById('qcB');
  const opEl = document.getElementById('qcOp');
  const btn = document.getElementById('qcBtn');
  const resultEl = document.getElementById('qcResult');
  btn.addEventListener('click', () => {
    const a = Number(aEl.value);
    const b = Number(bEl.value);
    const op = opEl.value;
    const res = compute(op, a, b);
    resultEl.textContent = `Result: ${Number.isFinite(res) ? res : 'NaN'}`;
  });
}

// Advanced Calculator
function setupAdvancedCalculator() {
  const n1 = document.getElementById('basicNum1');
  const n2 = document.getElementById('basicNum2');
  const op = document.getElementById('basicOp');
  const btn = document.getElementById('basicComputeBtn');
  const ans = document.getElementById('basicAnswer');

  btn.addEventListener('click', () => {
    const a = Number(n1.value);
    const b = Number(n2.value);
    const r = compute(op.value, a, b);
    basicAnswerValue = r;
    ans.textContent = `Answer: ${Number.isFinite(r) ? r : 'NaN'}`;
  });

  const fromEl = document.getElementById('convFrom');
  const toEl = document.getElementById('convTo');
  const convertBtn = document.getElementById('convertBtn');
  const out = document.getElementById('convertedOutput');

  convertBtn.addEventListener('click', async () => {
    const amount = Number(basicAnswerValue ?? 0);
    const from = fromEl.value;
    const to = toEl.value;
    try {
      const res = await fetch('/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, from, to }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Convert failed');
      const converted = data.data.converted;
      out.textContent = `Converted: ${formatCurrency(converted, to)}`;
    } catch (e) {
      out.textContent = 'Converted: —';
    }
  });
}

// Navigation
function setupNav() {
  const navDashboard = document.getElementById('navDashboard');
  const navCalculator = document.getElementById('navCalculator');
  const navAbout = document.getElementById('navAbout');
  const navContact = document.getElementById('navContact');
  const navTerms = document.getElementById('navTerms');
  const navLogout = document.getElementById('navLogout');

  navDashboard.addEventListener('click', async () => {
    if (!isAuthenticated) return showView('login');
    showView('dashboard');
    await refreshExpenses();
  });
  navCalculator.addEventListener('click', () => {
    if (!isAuthenticated) return showView('login');
    showView('calculator');
  });
  [navAbout, navContact, navTerms].forEach((el) =>
    el && el.addEventListener('click', () => alert('This is a demo app.'))
  );
  navLogout.addEventListener('click', () => {
    isAuthenticated = false;
    showView('login');
  });
}

// Wire up
window.addEventListener('DOMContentLoaded', () => {
  showView('login');
  document.getElementById('loginBtn').addEventListener('click', handleLogin);

  document.getElementById('addExpenseBtn').addEventListener('click', addExpense);
  document.getElementById('clearAllBtn').addEventListener('click', clearAllExpenses);
  setupExpenseTableDelegation();

  setupChat();
  setupQuickCalculator();
  setupAdvancedCalculator();
  setupNav();
});
