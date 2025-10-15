import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory data stores
let expenses = [];
let nextId = 1;

// Fixed demo exchange rates relative to USD
const rates = {
  USD: 1,
  EUR: 0.93,
  CAD: 1.27,
};

// Auth: simple demo login
app.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const isValidUser = username === 'Demo' && password === 'Demo123';
  if (!isValidUser) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  res.json({ success: true, message: 'Login successful' });
});

// Expenses
app.get('/expenses', (req, res) => {
  res.json({ success: true, data: expenses });
});

app.post('/expense', (req, res) => {
  const { title, amount, category, currency } = req.body || {};
  if (
    typeof title !== 'string' || title.trim().length === 0 ||
    typeof amount !== 'number' || Number.isNaN(amount) ||
    typeof category !== 'string' || category.trim().length === 0 ||
    typeof currency !== 'string' || currency.trim().length === 0
  ) {
    return res.status(400).json({ success: false, message: 'Invalid expense data' });
  }
  const expense = { id: nextId++, title: title.trim(), amount, category: category.trim(), currency: currency.trim() };
  expenses.push(expense);
  res.status(201).json({ success: true, data: expense });
});

app.delete('/expense/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = expenses.findIndex((e) => e.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }
  const [removed] = expenses.splice(index, 1);
  res.json({ success: true, data: removed });
});

// Currency conversion
app.post('/convert', (req, res) => {
  const { amount, from, to } = req.body || {};
  if (typeof amount !== 'number' || Number.isNaN(amount) || !rates[from] || !rates[to]) {
    return res.status(400).json({ success: false, message: 'Invalid conversion request' });
  }
  // Convert from source to USD, then to target
  const amountInUsd = amount / rates[from];
  const converted = amountInUsd * rates[to];
  res.json({ success: true, data: { amount, from, to, converted } });
});

app.listen(PORT, () => {
  console.log(`Extrack server running on http://localhost:${PORT}`);
});
