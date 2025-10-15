// Basic SPA navigation and app logic for Extrack

(function () {
  const API_BASE = '';
  const BUDGET = 15000;

  // Views
  const viewLogin = document.getElementById('view-login');
  const viewDashboard = document.getElementById('view-dashboard');
  const viewCalc = document.getElementById('view-calculator');
  const viewAbout = document.getElementById('view-about');
  const viewContact = document.getElementById('view-contact');
  const viewTerms = document.getElementById('view-terms');
  const views = { login: viewLogin, dashboard: viewDashboard, calculator: viewCalc, about: viewAbout, contact: viewContact, terms: viewTerms };

  // Nav
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  function setActiveNav(target) {
    navLinks.forEach((btn) => {
      if (btn.dataset.link === target) {
        btn.classList.add('text-gray-900', 'font-semibold', 'border-b-2', 'border-yellow-400');
      } else {
        btn.classList.remove('text-gray-900', 'font-semibold', 'border-b-2', 'border-yellow-400');
      }
    });
  }

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      if (key === name) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
    setActiveNav(name);
  }

  // Login
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const loginError = document.getElementById('loginError');
  const logoutBtn = document.getElementById('logoutBtn');

  function isLoggedIn() {
    return localStorage.getItem('extrackLoggedIn') === 'true';
  }

  function setLoggedIn(value) {
    localStorage.setItem('extrackLoggedIn', value ? 'true' : 'false');
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.classList.add('hidden');
      const payload = {
        username: loginUsername.value.trim(),
        password: loginPassword.value.trim(),
      };
      try {
        const res = await fetch(`${API_BASE}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || 'Login failed');
        setLoggedIn(true);
        showView('dashboard');
        await refreshExpenses();
      } catch (err) {
        loginError.classList.remove('hidden');
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      setLoggedIn(false);
      showView('login');
    });
  }

  // Dashboard: expenses
  const expenseTitle = document.getElementById('expenseTitle');
  const expenseAmount = document.getElementById('expenseAmount');
  const expenseCategory = document.getElementById('expenseCategory');
  const expenseCurrency = document.getElementById('expenseCurrency');
  const addExpenseBtn = document.getElementById('addExpenseBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const expenseError = document.getElementById('expenseError');
  const expensesTbody = document.getElementById('expensesTbody');
  const totalSpentEl = document.getElementById('totalSpent');
  const remainingBudgetEl = document.getElementById('remainingBudget');
  const expenseCount = document.getElementById('expenseCount');

  function formatCurrency(n) {
    return `$${Number(n).toFixed(2)}`;
  }

  function recalcTotals(items) {
    const total = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
    totalSpentEl.textContent = formatCurrency(total);
    remainingBudgetEl.textContent = formatCurrency(BUDGET - total);
  }

  function renderExpenses(items) {
    expensesTbody.innerHTML = '';
    items.forEach((it) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="py-2 pr-4">${it.title}</td>
        <td class="py-2 pr-4">${it.category}</td>
        <td class="py-2 pr-4">${Number(it.amount).toFixed(2)}</td>
        <td class="py-2 pr-4">${it.currency}</td>
        <td class="py-2 pr-4">
          <button data-id="${it.id}" class="delBtn bg-gray-100 hover:bg-gray-200 rounded px-2 py-1 text-xs">Delete</button>
        </td>
      `;
      expensesTbody.appendChild(tr);
    });
    expenseCount.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;
    // Wire delete buttons
    Array.from(document.querySelectorAll('.delBtn')).forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await fetch(`${API_BASE}/expense/${id}`, { method: 'DELETE' });
        await refreshExpenses();
      });
    });
  }

  async function refreshExpenses() {
    const res = await fetch(`${API_BASE}/expenses`);
    const data = await res.json();
    const items = data && data.data ? data.data : [];
    renderExpenses(items);
    recalcTotals(items);
  }

  if (addExpenseBtn) {
    addExpenseBtn.addEventListener('click', async () => {
      expenseError.classList.add('hidden');
      const title = expenseTitle.value.trim();
      const amount = parseFloat(expenseAmount.value);
      if (!title || !isFinite(amount)) {
        expenseError.classList.remove('hidden');
        return;
      }
      const payload = {
        title,
        amount,
        category: expenseCategory.value.trim() || 'General',
        currency: expenseCurrency.value || 'USD',
      };
      await fetch(`${API_BASE}/expense`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      expenseTitle.value = '';
      expenseAmount.value = '';
      expenseCategory.value = '';
      await refreshExpenses();
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', async () => {
      await fetch(`${API_BASE}/expenses`, { method: 'DELETE' });
      await refreshExpenses();
    });
  }

  // Quick Chat
  const chatBox = document.getElementById('chatBox');
  const chatInput = document.getElementById('chatInput');
  const chatSendBtn = document.getElementById('chatSendBtn');

  function appendChat(role, text) {
    const wrap = document.createElement('div');
    wrap.className = 'flex items-start gap-2';
    const badge = document.createElement('div');
    badge.className = role === 'user'
      ? 'w-6 h-6 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold'
      : 'w-6 h-6 rounded-full bg-yellow-400 text-white flex items-center justify-center text-xs font-bold';
    badge.textContent = role === 'user' ? 'U' : 'E';
    const bubble = document.createElement('div');
    bubble.className = 'bg-white border border-gray-200 rounded-md px-3 py-2 shadow-sm text-sm max-w-[80%]';
    bubble.textContent = text;
    wrap.appendChild(badge);
    wrap.appendChild(bubble);
    chatBox.appendChild(wrap);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function exbotReply(text) {
    const lower = text.toLowerCase();
    if (lower.includes('budget')) return 'Your default budget is $15,000. You can change code to adjust it!';
    if (lower.includes('total')) return 'Total spent updates automatically as you add or delete expenses.';
    if (lower.includes('hello') || lower.includes('hi')) return 'Hello! I am Exbot. How can I help today?';
    return 'Thanks! I am a simple demo bot. Try asking about budget or totals.';
  }

  if (chatSendBtn) {
    chatSendBtn.addEventListener('click', () => {
      const q = chatInput.value.trim();
      if (!q) return;
      appendChat('user', q);
      chatInput.value = '';
      setTimeout(() => appendChat('bot', exbotReply(q)), 300);
    });
  }

  // Quick Calculator
  const quickA = document.getElementById('quickA');
  const quickB = document.getElementById('quickB');
  const quickOp = document.getElementById('quickOp');
  const quickCalcBtn = document.getElementById('quickCalcBtn');
  const quickResult = document.getElementById('quickResult');

  if (quickCalcBtn) {
    quickCalcBtn.addEventListener('click', () => {
      const a = parseFloat(quickA.value);
      const b = parseFloat(quickB.value);
      let r = 0;
      switch (quickOp.value) {
        case 'add': r = a + b; break;
        case 'sub': r = a - b; break;
        case 'mul': r = a * b; break;
        case 'div': r = b === 0 ? NaN : a / b; break;
      }
      quickResult.textContent = `Result: ${isFinite(r) ? r : 'NaN'}`;
    });
  }

  // Advanced Calculator
  const calcNum1 = document.getElementById('calcNum1');
  const calcNum2 = document.getElementById('calcNum2');
  const calcOp = document.getElementById('calcOp');
  const computeBtn = document.getElementById('computeBtn');
  const calcAnswer = document.getElementById('calcAnswer');
  let lastAnswer = null;

  if (computeBtn) {
    computeBtn.addEventListener('click', () => {
      const a = parseFloat(calcNum1.value);
      const b = parseFloat(calcNum2.value);
      let r = 0;
      switch (calcOp.value) {
        case 'add': r = a + b; break;
        case 'sub': r = a - b; break;
        case 'mul': r = a * b; break;
        case 'div': r = b === 0 ? NaN : a / b; break;
      }
      lastAnswer = r;
      calcAnswer.textContent = `Answer: ${isFinite(r) ? r : 'NaN'}`;
    });
  }

  // Currency converter
  const convFrom = document.getElementById('convFrom');
  const convTo = document.getElementById('convTo');
  const convertBtn = document.getElementById('convertBtn');
  const convResult = document.getElementById('convResult');

  if (convertBtn) {
    convertBtn.addEventListener('click', async () => {
      const amount = Number(lastAnswer);
      if (!isFinite(amount)) {
        convResult.textContent = 'Converted: —';
        return;
      }
      const res = await fetch(`${API_BASE}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, from: convFrom.value, to: convTo.value }),
      });
      const data = await res.json();
      if (data && data.success) {
        convResult.textContent = `Converted: ${Number(data.data.converted).toFixed(2)} ${data.data.to}`;
      } else {
        convResult.textContent = 'Converted: —';
      }
    });
  }

  // Wire nav links
  navLinks.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.dataset.link;
      if (target === 'dashboard' && !isLoggedIn()) {
        showView('login');
        return;
      }
      showView(target);
      if (target === 'dashboard') await refreshExpenses();
    });
  });

  // Initial route
  if (isLoggedIn()) {
    showView('dashboard');
    refreshExpenses();
  } else {
    showView('login');
  }
})();

