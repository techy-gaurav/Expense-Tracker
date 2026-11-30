'use strict';

// Keep the original storage key so existing Ledger transactions are preserved.
const STORAGE_KEY = 'ledger.transactions.v1';
const BUDGET_KEY = 'ledger.monthlyBudget.v1';
let transactions = [];
let editingId = null;
let categoryChart = null;
let monthlyChart = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const form = $('txForm');
const descriptionField = $('description');
const amountField = $('amount');
const dateField = $('date');
const typeField = $('type');
const categoryField = $('category');
const formError = $('formError');
const submitBtn = $('submitBtn');
const cancelEditBtn = $('cancelEditBtn');
const txBody = $('txBody');
const listEmpty = $('listEmpty');
const filterType = $('filterType');
const filterCategory = $('filterCategory');
const filterSearch = $('filterSearch');
const monthFilter = $('monthFilter');
const toast = $('toast');
let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 20000;

function formatCurrency(value, compact = false) {
  const amount = Number(value) || 0;
  if (compact && Math.abs(amount) >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (compact && Math.abs(amount) >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
}
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
}
function monthKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; }
function localISODate(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function parseDate(value) { return new Date(`${value}T00:00:00`); }
function formatDate(value) { return value ? parseDate(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; }
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function loadTransactions() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    transactions = Array.isArray(parsed) ? parsed.filter(item => item && item.id != null) : [];
  } catch (error) {
    console.error('Unable to load saved transactions:', error);
    transactions = [];
    showToast('Saved data could not be read. A fresh list was opened.');
  }
}
function saveTransactions() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
  catch (error) { console.error('Unable to save transactions:', error); showToast('Storage is full. Export a CSV backup.'); }
}
function getPeriodTransactions() {
  const choice = monthFilter.value;
  if (choice === 'all') return transactions;
  const target = new Date();
  if (choice === 'previous') { target.setDate(1); target.setMonth(target.getMonth() - 1); }
  const key = monthKey(target);
  return transactions.filter(item => String(item.date || '').slice(0, 7) === key);
}
function totals(items) {
  const income = items.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = items.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
  return { income, expense, balance: income - expense };
}
function renderHeader() {
  const now = new Date();
  $('todayLabel').textContent = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const periodName = monthFilter.value === 'all' ? 'All time' : monthFilter.value === 'previous' ? 'Last month' : 'This month';
  $('periodText').textContent = `Overview · ${periodName}`;
  $('pageBreadcrumb').textContent = 'Overview';
}
function renderStats() {
  const values = totals(getPeriodTransactions());
  $('balanceAmount').textContent = formatCurrency(values.balance);
  $('totalIncome').textContent = formatCurrency(values.income);
  $('totalExpense').textContent = formatCurrency(values.expense);
  $('totalCount').textContent = getPeriodTransactions().length;
  $('balanceStatus').textContent = values.balance < 0 ? '● Deficit' : '● Positive';
}
function renderCategoryOptions() {
  const current = filterCategory.value;
  const categories = [...new Set(transactions.map(item => item.category).filter(Boolean))].sort();
  filterCategory.innerHTML = '<option value="all">All categories</option>' + categories.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join('');
  filterCategory.value = categories.includes(current) ? current : 'all';
}
function getFilteredTransactions() {
  const search = filterSearch.value.trim().toLowerCase();
  return getPeriodTransactions().filter(item => filterType.value === 'all' || item.type === filterType.value)
    .filter(item => filterCategory.value === 'all' || item.category === filterCategory.value)
    .filter(item => !search || String(item.description).toLowerCase().includes(search) || String(item.category).toLowerCase().includes(search))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.id) - Number(a.id));
}
function renderTable() {
  const list = getFilteredTransactions();
  txBody.innerHTML = list.map(item => {
    const isIncome = item.type === 'income';
    const symbol = isIncome ? '↙' : '↗';
    return `<tr>
      <td><div class="transaction-name"><span class="transaction-symbol ${isIncome ? 'symbol-income' : 'symbol-expense'}">${symbol}</span><span>${escapeHTML(item.description)}</span></div></td>
      <td><span class="category-pill">${escapeHTML(item.category)}</span></td>
      <td>${formatDate(item.date)}</td>
      <td><span class="type-label ${isIncome ? 'income' : 'expense'}">${isIncome ? 'Income' : 'Expense'}</span></td>
      <td class="amount-cell ${isIncome ? 'income' : 'expense'}">${isIncome ? '+' : '−'}${formatCurrency(item.amount)}</td>
      <td class="row-actions"><button class="row-action" data-action="edit" data-id="${Number(item.id)}" aria-label="Edit ${escapeHTML(item.description)}">Edit</button><button class="row-action delete" data-action="delete" data-id="${Number(item.id)}" aria-label="Delete ${escapeHTML(item.description)}">×</button></td>
    </tr>`;
  }).join('');
  const isEmpty = transactions.length === 0;
  listEmpty.classList.toggle('visible', isEmpty);
  $('entryCount').textContent = `${list.length} of ${transactions.length} transactions`;
  if (!isEmpty && list.length === 0) txBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:28px;color:#9da2b3">No matching transactions. Try changing your filters.</td></tr>';
}
function chartDefaults() {
  return { responsive: true, maintainAspectRatio: false, animation: { duration: 650 }, plugins: { legend: { display: false }, tooltip: { backgroundColor: '#20213a', padding: 11, cornerRadius: 9, titleFont: { family: 'DM Sans' }, bodyFont: { family: 'DM Sans' }, callbacks: { label: context => `${context.dataset.label || context.label}: ${formatCurrency(context.raw)}` } } } };
}
function renderCharts() {
  const periodItems = getPeriodTransactions();
  const expenseByCategory = {};
  periodItems.filter(item => item.type === 'expense').forEach(item => { expenseByCategory[item.category] = (expenseByCategory[item.category] || 0) + Number(item.amount); });
  const categoryLabels = Object.keys(expenseByCategory);
  const categoryValues = Object.values(expenseByCategory);
  const categoryCanvas = $('categoryChart');
  $('categoryChartEmpty').style.display = categoryLabels.length ? 'none' : 'block';
  $('donutTotal').textContent = formatCurrency(categoryValues.reduce((sum, value) => sum + value, 0), true);
  if (typeof Chart === 'undefined') {
    $('categoryChartEmpty').textContent = 'Charts require an internet connection. Other features are available.';
    $('categoryChartEmpty').style.display = 'block';
    $('monthlyChartEmpty').textContent = 'Charts require an internet connection. Other features are available.';
    $('monthlyChartEmpty').style.display = 'block';
    return;
  }
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(categoryCanvas, {
    type: 'doughnut',
    data: { labels: categoryLabels, datasets: [{ data: categoryValues, backgroundColor: ['#746bff','#20b486','#ff8994','#58a8e9','#f1b84b','#a48ae8','#49b8c5','#f29a62'], borderWidth: 0, hoverOffset: 9, spacing: 3, borderRadius: 5 }] },
    options: { ...chartDefaults(), cutout: '76%', plugins: { ...chartDefaults().plugins, legend: { display: true, position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 7, padding: 13, color: getComputedStyle(document.body).getPropertyValue('--muted').trim(), font: { family: 'DM Sans', size: 9 } } } } }
  });

  const labels = [], incomeData = [], expenseData = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = monthKey(date);
    const items = transactions.filter(item => String(item.date || '').slice(0, 7) === key);
    const sums = totals(items);
    labels.push(date.toLocaleDateString('en-IN', { month: 'short' }));
    incomeData.push(sums.income);
    expenseData.push(sums.expense);
  }
  $('monthlyChartEmpty').style.display = incomeData.some(Boolean) || expenseData.some(Boolean) ? 'none' : 'block';
  if (monthlyChart) monthlyChart.destroy();
  monthlyChart = new Chart($('monthlyChart'), {
    type: 'bar',
    data: { labels, datasets: [
      { label: 'Income', data: incomeData, backgroundColor: '#766dff', borderRadius: 6, maxBarThickness: 19 },
      { label: 'Expense', data: expenseData, backgroundColor: '#ff8b96', borderRadius: 6, maxBarThickness: 19 }
    ] },
    options: { ...chartDefaults(), scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: '#a0a5b6', font: { family: 'DM Sans', size: 9 } } },
      y: { beginAtZero: true, grid: { color: '#f0f1f6', drawBorder: false }, border: { display: false }, ticks: { color: '#a0a5b6', maxTicksLimit: 5, callback: value => formatCurrency(value, true), font: { family: 'DM Sans', size: 9 } } }
    }, plugins: { ...chartDefaults().plugins, legend: { display: false } } }
  });
}
function renderBudget() {
  const thisMonth = transactions.filter(item => String(item.date || '').slice(0, 7) === monthKey());
  const spent = totals(thisMonth).expense;
  const percent = monthlyBudget > 0 ? Math.round(spent / monthlyBudget * 100) : 0;
  const safePercent = Math.min(percent, 100);
  $('budgetLimit').textContent = formatCurrency(monthlyBudget, true);
  $('budgetSpent').textContent = formatCurrency(spent, true);
  $('budgetProgress').style.width = `${safePercent}%`;
  $('budgetProgress').style.background = percent >= 100 ? 'linear-gradient(90deg,#ef6b75,#f59aa0)' : percent >= 80 ? 'linear-gradient(90deg,#f1b84b,#f5ce7c)' : 'linear-gradient(90deg,#6d65ff,#a39dff)';
  $('budgetPercent').textContent = `${percent}% used`;
  $('budgetRemaining').textContent = `${formatCurrency(Math.max(0, monthlyBudget - spent), true)} remaining`;
  $('budgetMessage').textContent = percent >= 100 ? 'You’ve crossed your monthly budget. Review your spending.' : percent >= 80 ? 'You’re close to your limit. Keep an eye on new expenses.' : 'You’re on track. Keep building healthy money habits.';
}
function renderAll() { renderHeader(); renderStats(); renderCategoryOptions(); renderTable(); renderCharts(); renderBudget(); }
function resetForm() {
  form.reset();
  editingId = null;
  $('txId').value = '';
  typeField.value = 'expense';
  dateField.value = localISODate();
  document.querySelectorAll('.type-option').forEach(button => button.classList.toggle('active', button.dataset.type === 'expense'));
  submitBtn.innerHTML = 'Save transaction <span>→</span>';
  cancelEditBtn.hidden = true;
  formError.textContent = '';
}
function validate(data) {
  if (!data.description.trim()) return 'Please enter a description.';
  if (!Number.isFinite(data.amount) || data.amount <= 0) return 'Enter an amount greater than zero.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || Number.isNaN(parseDate(data.date).getTime())) return 'Please choose a valid date.';
  if (!['income', 'expense'].includes(data.type)) return 'Choose income or expense.';
  if (!data.category) return 'Please choose a category.';
  return '';
}
function saveTransaction(data) {
  if (editingId !== null) {
    const index = transactions.findIndex(item => Number(item.id) === Number(editingId));
    if (index !== -1) transactions[index] = { ...transactions[index], ...data };
  } else transactions.push({ id: Date.now(), ...data });
  saveTransactions();
  renderAll();
}
function startEdit(id) {
  const item = transactions.find(transaction => Number(transaction.id) === Number(id));
  if (!item) return;
  editingId = item.id;
  $('txId').value = item.id;
  descriptionField.value = item.description;
  amountField.value = item.amount;
  dateField.value = item.date;
  typeField.value = item.type;
  categoryField.value = item.category;
  document.querySelectorAll('.type-option').forEach(button => button.classList.toggle('active', button.dataset.type === item.type));
  submitBtn.innerHTML = 'Update transaction <span>→</span>';
  cancelEditBtn.hidden = false;
  $('quickAdd').scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => descriptionField.focus(), 350);
}
function exportCSV() {
  if (!transactions.length) return showToast('No transactions available to export.');
  const rows = [['Date','Description','Type','Category','Amount'], ...transactions.map(item => [item.date,item.description,item.type,item.category,Number(item.amount).toFixed(2)])];
  const csv = rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = `ledger-pro-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  showToast('Your CSV report is ready.');
}
function openBudgetModal() { $('budgetInput').value = monthlyBudget; $('budgetError').textContent = ''; $('budgetModal').classList.add('open'); $('budgetModal').setAttribute('aria-hidden','false'); $('budgetInput').focus(); }
function closeBudgetModal() { $('budgetModal').classList.remove('open'); $('budgetModal').setAttribute('aria-hidden','true'); }

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = { description: descriptionField.value.trim(), amount: Number(amountField.value), date: dateField.value, type: typeField.value, category: categoryField.value };
  const error = validate(data);
  if (error) { formError.textContent = error; return; }
  const wasEditing = editingId !== null;
  saveTransaction(data); resetForm(); showToast(wasEditing ? 'Transaction updated.' : 'Transaction added.');
});
cancelEditBtn.addEventListener('click', resetForm);
document.querySelectorAll('.type-option').forEach(button => button.addEventListener('click', () => {
  typeField.value = button.dataset.type;
  document.querySelectorAll('.type-option').forEach(option => option.classList.toggle('active', option === button));
  if (typeField.value === 'income' && categoryField.value !== 'Salary') categoryField.value = 'Salary';
  if (typeField.value === 'expense' && categoryField.value === 'Salary') categoryField.value = 'Food';
}));
txBody.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === 'edit') startEdit(id);
  if (button.dataset.action === 'delete' && confirm('Delete this transaction? This action cannot be undone.')) {
    transactions = transactions.filter(item => Number(item.id) !== id);
    saveTransactions(); renderAll(); showToast('Transaction deleted.');
  }
});
[filterType, filterCategory, filterSearch].forEach(element => element.addEventListener('input', renderTable));
monthFilter.addEventListener('change', renderAll);
$('exportBtn').addEventListener('click', exportCSV);
$('clearAllBtn').addEventListener('click', () => {
  if (!transactions.length) return showToast('There is no data to clear.');
  if (confirm('Permanently delete every saved transaction from this browser? Export a CSV backup first if needed.')) {
    transactions = []; saveTransactions(); resetForm(); renderAll(); showToast('All transactions cleared.');
  }
});
$('jumpToForm').addEventListener('click', () => $('quickAdd').scrollIntoView({ behavior: 'smooth', block: 'center' }));
$('emptyAddBtn').addEventListener('click', () => $('quickAdd').scrollIntoView({ behavior: 'smooth', block: 'center' }));
$('editBudgetBtn').addEventListener('click', openBudgetModal);
$('closeBudgetModal').addEventListener('click', closeBudgetModal);
$('budgetModal').addEventListener('click', event => { if (event.target === $('budgetModal')) closeBudgetModal(); });
$('saveBudgetBtn').addEventListener('click', () => {
  const value = Number($('budgetInput').value);
  if (!Number.isFinite(value) || value <= 0) { $('budgetError').textContent = 'Enter a budget greater than zero.'; return; }
  monthlyBudget = value; localStorage.setItem(BUDGET_KEY, String(monthlyBudget)); renderBudget(); closeBudgetModal(); showToast('Monthly budget updated.');
});
$('themeToggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('ledger.theme.v1', document.body.classList.contains('dark') ? 'dark' : 'light');
  renderCharts();
});
if (localStorage.getItem('ledger.theme.v1') === 'dark') document.body.classList.add('dark');
$('mobileMenu').addEventListener('click', () => $('sidebar').classList.toggle('open'));
document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => {
  document.querySelectorAll('.nav-link').forEach(item => item.classList.toggle('active', item === link));
  $('pageBreadcrumb').textContent = link.textContent.trim();
  $('sidebar').classList.remove('open');
}));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeBudgetModal(); });

loadTransactions();
resetForm();
renderAll();
