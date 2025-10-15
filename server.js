const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory data store
let expenses = [];
let nextExpenseId = 1;

// Demo currency rates relative to USD
const RATES = {
  USD: 1,
  EUR: 0.93,
  CAD: 1.27,
};

// Helpers
function isValidUsername(username) {
  return /^[A-Z][A-Za-z0-9_]*$/.test(username);
}

function validateLogin(username, password) {
  if (!isValidUsername(username)) return false;
  // Demo credentials only
  return username === 'Demo' && password === 'Demo123';
}

// Routes
app.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const ok = validateLogin(username, password);
  if (!ok) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  return res.json({ success: true, message: 'Login successful' });
});

app.get('/expenses', (req, res) => {
  res.json({ success: true, data: expenses });
});

app.post('/expense', (req, res) => {
  const { title, amount, category, currency } = req.body || {};
  if (!title || typeof amount !== 'number' || !isFinite(amount)) {
    return res.status(400).json({ success: false, message: 'Invalid expense payload' });
  }
  const item = {
    id: nextExpenseId++,
    title: String(title),
    amount: Number(amount),
    category: category ? String(category) : 'General',
    currency: currency || 'USD',
  };
  expenses.push(item);
  res.status(201).json({ success: true, data: item });
});

app.delete('/expense/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = expenses.findIndex((e) => e.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }
  const [deleted] = expenses.splice(index, 1);
  res.json({ success: true, data: deleted });
});

app.delete('/expenses', (req, res) => {
  expenses = [];
  nextExpenseId = 1;
  res.json({ success: true, message: 'All expenses cleared' });
});

app.post('/convert', (req, res) => {
  const { amount, from, to } = req.body || {};
  if (typeof amount !== 'number' || !isFinite(amount)) {
    return res.status(400).json({ success: false, message: 'Invalid amount' });
  }
  const fromRate = RATES[String(from).toUpperCase()];
  const toRate = RATES[String(to).toUpperCase()];
  if (!fromRate || !toRate) {
    return res.status(400).json({ success: false, message: 'Unsupported currency' });
  }
  const inUsd = amount / fromRate;
  const converted = inUsd * toRate;
  res.json({ success: true, data: { amount, from: String(from).toUpperCase(), to: String(to).toUpperCase(), converted } });
});

// Health check
app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Extrack server running at http://localhost:${PORT}`);
});

