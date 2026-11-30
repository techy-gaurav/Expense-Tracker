// LEDGER PRO - Simple JavaScript Code
// This project stores transactions in the browser using Local Storage.

const STORAGE_KEY = "ledger.transactions.v1";
const BUDGET_KEY = "ledger.monthlyBudget.v1";

let transactions = [];
let editId = null;
let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 20000;
let categoryChart = null;
let monthlyChart = null;

// Get an HTML element using its ID
function getElement(id) {
    return document.getElementById(id);
}

// Set today's date in the date field
function setTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    getElement("date").value = `${year}-${month}-${day}`;
}

// Show a small message on the screen
function showMessage(message) {
    const toast = getElement("toast");
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(function () {
        toast.classList.remove("show");
    }, 2000);
}

// Load saved transactions from Local Storage
function loadTransactions() {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (savedData !== null) {
        try {
            transactions = JSON.parse(savedData);
        } catch (error) {
            transactions = [];
        }
    }

    if (!Array.isArray(transactions)) {
        transactions = [];
    }
}

// Save transactions in Local Storage
function saveTransactions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Convert a number into Indian currency format
function money(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

// Get transactions according to selected month
function getMonthTransactions() {
    const selectedMonth = getElement("monthFilter").value;
    const today = new Date();

    if (selectedMonth === "all") {
        return transactions;
    }

    if (selectedMonth === "previous") {
        today.setDate(1);
        today.setMonth(today.getMonth() - 1);
    }

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const monthText = year + "-" + month;

    return transactions.filter(function (item) {
        return item.date.startsWith(monthText);
    });
}

// Calculate income, expenses and balance
function calculateTotals(list) {
    let income = 0;
    let expense = 0;

    for (let i = 0; i < list.length; i++) {
        if (list[i].type === "income") {
            income = income + Number(list[i].amount);
        } else {
            expense = expense + Number(list[i].amount);
        }
    }

    return {
        income: income,
        expense: expense,
        balance: income - expense
    };
}

// Update the four dashboard cards
function updateDashboard() {
    const list = getMonthTransactions();
    const total = calculateTotals(list);

    getElement("balanceAmount").textContent = money(total.balance);
    getElement("totalIncome").textContent = money(total.income);
    getElement("totalExpense").textContent = money(total.expense);
    getElement("totalCount").textContent = list.length;

    if (total.balance < 0) {
        getElement("balanceStatus").textContent = "● Deficit";
    } else {
        getElement("balanceStatus").textContent = "● Positive";
    }

    const today = new Date();
    getElement("todayLabel").textContent = today.toLocaleDateString("en-IN", {
        weekday: "short", day: "numeric", month: "short"
    });

    const monthChoice = getElement("monthFilter").value;
    if (monthChoice === "all") {
        getElement("periodText").textContent = "Overview · All time";
    } else if (monthChoice === "previous") {
        getElement("periodText").textContent = "Overview · Last month";
    } else {
        getElement("periodText").textContent = "Overview · This month";
    }
}

// Display transactions in the table
function displayTransactions() {
    const tableBody = getElement("txBody");
    const searchText = getElement("filterSearch").value.toLowerCase();
    const selectedType = getElement("filterType").value;
    const selectedCategory = getElement("filterCategory").value;
    const list = getMonthTransactions();

    tableBody.innerHTML = "";
    let shownCount = 0;

    // Show latest transactions first
    list.sort(function (a, b) {
        return b.date.localeCompare(a.date) || b.id - a.id;
    });

    for (let i = 0; i < list.length; i++) {
        const item = list[i];
        const matchesSearch = item.description.toLowerCase().includes(searchText) ||
            item.category.toLowerCase().includes(searchText);
        const matchesType = selectedType === "all" || item.type === selectedType;
        const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;

        if (matchesSearch && matchesType && matchesCategory) {
            const row = document.createElement("tr");
            const typeClass = item.type === "income" ? "income" : "expense";
            const sign = item.type === "income" ? "+" : "−";

            row.innerHTML = `
                <td><div class="transaction-name"><span class="transaction-symbol ${item.type === "income" ? "symbol-income" : "symbol-expense"}">${item.type === "income" ? "↙" : "↗"}</span><span></span></div></td>
                <td><span class="category-pill"></span></td>
                <td>${item.date}</td>
                <td><span class="type-label ${typeClass}">${item.type}</span></td>
                <td class="amount-cell ${typeClass}">${sign}${money(item.amount)}</td>
                <td class="row-actions">
                    <button class="row-action edit-button">Edit</button>
                    <button class="row-action delete delete-button">×</button>
                </td>
            `;

            // Add user-entered text safely
            row.querySelector(".transaction-name span:last-child").textContent = item.description;
            row.querySelector(".category-pill").textContent = item.category;

            row.querySelector(".edit-button").addEventListener("click", function () {
                editTransaction(item.id);
            });

            row.querySelector(".delete-button").addEventListener("click", function () {
                deleteTransaction(item.id);
            });

            tableBody.appendChild(row);
            shownCount++;
        }
    }

    getElement("listEmpty").classList.toggle("visible", transactions.length === 0);
    getElement("entryCount").textContent = shownCount + " of " + transactions.length + " transactions";

    if (transactions.length > 0 && shownCount === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:28px">No matching transactions found.</td></tr>';
    }
}

// Update category filter options
function updateCategoryFilter() {
    const categorySelect = getElement("filterCategory");
    const oldValue = categorySelect.value;
    const categories = [];

    for (let i = 0; i < transactions.length; i++) {
        const category = transactions[i].category;
        if (!categories.includes(category)) {
            categories.push(category);
        }
    }

    categorySelect.innerHTML = '<option value="all">All categories</option>';

    for (let i = 0; i < categories.length; i++) {
        const option = document.createElement("option");
        option.value = categories[i];
        option.textContent = categories[i];
        categorySelect.appendChild(option);
    }

    if (categories.includes(oldValue)) {
        categorySelect.value = oldValue;
    }
}

// Update the monthly budget section
function updateBudget() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const currentMonth = year + "-" + month;
    let spent = 0;

    for (let i = 0; i < transactions.length; i++) {
        if (transactions[i].date.startsWith(currentMonth) && transactions[i].type === "expense") {
            spent = spent + Number(transactions[i].amount);
        }
    }

    const percent = Math.round((spent / monthlyBudget) * 100);
    const progress = Math.min(percent, 100);

    getElement("budgetLimit").textContent = money(monthlyBudget);
    getElement("budgetSpent").textContent = money(spent);
    getElement("budgetProgress").style.width = progress + "%";
    getElement("budgetPercent").textContent = percent + "% used";
    getElement("budgetRemaining").textContent = money(Math.max(0, monthlyBudget - spent)) + " remaining";

    if (percent >= 100) {
        getElement("budgetMessage").textContent = "You have crossed your monthly budget.";
    } else if (percent >= 80) {
        getElement("budgetMessage").textContent = "You are close to your monthly budget.";
    } else {
        getElement("budgetMessage").textContent = "You are within your monthly budget.";
    }
}

// Draw the two charts using Chart.js
function updateCharts() {
    if (typeof Chart === "undefined") {
        getElement("categoryChartEmpty").textContent = "Connect to the internet to view charts.";
        getElement("monthlyChartEmpty").textContent = "Connect to the internet to view charts.";
        return;
    }

    const list = getMonthTransactions();
    const categoryNames = [];
    const categoryAmounts = [];

    for (let i = 0; i < list.length; i++) {
        if (list[i].type === "expense") {
            const category = list[i].category;
            const index = categoryNames.indexOf(category);
            if (index === -1) {
                categoryNames.push(category);
                categoryAmounts.push(Number(list[i].amount));
            } else {
                categoryAmounts[index] = categoryAmounts[index] + Number(list[i].amount);
            }
        }
    }

    let categoryTotal = 0;
    for (let i = 0; i < categoryAmounts.length; i++) {
        categoryTotal = categoryTotal + categoryAmounts[i];
    }
    getElement("donutTotal").textContent = money(categoryTotal);
    getElement("categoryChartEmpty").style.display = categoryNames.length ? "none" : "block";

    if (categoryChart) categoryChart.destroy();
    categoryChart = new Chart(getElement("categoryChart"), {
        type: "doughnut",
        data: {
            labels: categoryNames,
            datasets: [{ data: categoryAmounts, backgroundColor: ["#746bff", "#20b486", "#ff8994", "#58a8e9", "#f1b84b", "#a48ae8"] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    const monthLabels = [];
    const incomeValues = [];
    const expenseValues = [];
    const now = new Date();

    for (let back = 5; back >= 0; back--) {
        const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const key = year + "-" + month;
        let income = 0;
        let expense = 0;

        for (let i = 0; i < transactions.length; i++) {
            if (transactions[i].date.startsWith(key)) {
                if (transactions[i].type === "income") income += Number(transactions[i].amount);
                else expense += Number(transactions[i].amount);
            }
        }

        monthLabels.push(date.toLocaleDateString("en-IN", { month: "short" }));
        incomeValues.push(income);
        expenseValues.push(expense);
    }

    getElement("monthlyChartEmpty").style.display = "none";
    if (monthlyChart) monthlyChart.destroy();
    monthlyChart = new Chart(getElement("monthlyChart"), {
        type: "bar",
        data: {
            labels: monthLabels,
            datasets: [
                { label: "Income", data: incomeValues, backgroundColor: "#766dff" },
                { label: "Expense", data: expenseValues, backgroundColor: "#ff8b96" }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// Refresh all sections of the dashboard
function updatePage() {
    updateDashboard();
    updateCategoryFilter();
    displayTransactions();
    updateBudget();
    updateCharts();
}

// Clear the form after saving or cancelling
function clearForm() {
    getElement("txForm").reset();
    getElement("type").value = "expense";
    getElement("submitBtn").innerHTML = 'Save transaction <span>→</span>';
    getElement("cancelEditBtn").hidden = true;
    getElement("formError").textContent = "";
    editId = null;
    setTodayDate();
    document.querySelectorAll(".type-option").forEach(function (button) {
        button.classList.toggle("active", button.dataset.type === "expense");
    });
}

// Check form values before saving
function validateForm(description, amount, date) {
    if (description === "") return "Please enter a description.";
    if (amount <= 0 || isNaN(amount)) return "Enter an amount greater than zero.";
    if (date === "") return "Please select a date.";
    return "";
}

// Add a new transaction or update an existing one
getElement("txForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const description = getElement("description").value.trim();
    const amount = Number(getElement("amount").value);
    const date = getElement("date").value;
    const type = getElement("type").value;
    const category = getElement("category").value;

    const error = validateForm(description, amount, date);
    if (error !== "") {
        getElement("formError").textContent = error;
        return;
    }

    if (editId === null) {
        const newTransaction = {
            id: Date.now(), description: description, amount: amount,
            date: date, type: type, category: category
        };
        transactions.push(newTransaction);
        showMessage("Transaction added successfully!");
    } else {
        for (let i = 0; i < transactions.length; i++) {
            if (transactions[i].id === editId) {
                transactions[i].description = description;
                transactions[i].amount = amount;
                transactions[i].date = date;
                transactions[i].type = type;
                transactions[i].category = category;
            }
        }
        showMessage("Transaction updated successfully!");
    }

    saveTransactions();
    clearForm();
    updatePage();
});

// Put selected transaction details back into the form for editing
function editTransaction(id) {
    for (let i = 0; i < transactions.length; i++) {
        if (transactions[i].id === id) {
            const item = transactions[i];
            editId = id;
            getElement("description").value = item.description;
            getElement("amount").value = item.amount;
            getElement("date").value = item.date;
            getElement("type").value = item.type;
            getElement("category").value = item.category;
            getElement("submitBtn").innerHTML = 'Update transaction <span>→</span>';
            getElement("cancelEditBtn").hidden = false;

            document.querySelectorAll(".type-option").forEach(function (button) {
                button.classList.toggle("active", button.dataset.type === item.type);
            });
            getElement("quickAdd").scrollIntoView({ behavior: "smooth" });
            break;
        }
    }
}

// Delete a transaction
function deleteTransaction(id) {
    if (confirm("Do you want to delete this transaction?")) {
        transactions = transactions.filter(function (item) {
            return item.id !== id;
        });
        saveTransactions();
        updatePage();
        showMessage("Transaction deleted.");
    }
}

// Change between income and expense
const typeButtons = document.querySelectorAll(".type-option");
typeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        getElement("type").value = button.dataset.type;
        typeButtons.forEach(function (item) {
            item.classList.toggle("active", item === button);
        });
    });
});

// Search and filter transactions
getElement("filterSearch").addEventListener("input", displayTransactions);
getElement("filterType").addEventListener("change", displayTransactions);
getElement("filterCategory").addEventListener("change", displayTransactions);
getElement("monthFilter").addEventListener("change", updatePage);

// Cancel editing
getElement("cancelEditBtn").addEventListener("click", clearForm);

// Open and close budget popup
getElement("editBudgetBtn").addEventListener("click", function () {
    getElement("budgetInput").value = monthlyBudget;
    getElement("budgetError").textContent = "";
    getElement("budgetModal").classList.add("open");
});

getElement("closeBudgetModal").addEventListener("click", function () {
    getElement("budgetModal").classList.remove("open");
});

// Save monthly budget
getElement("saveBudgetBtn").addEventListener("click", function () {
    const newBudget = Number(getElement("budgetInput").value);
    if (newBudget <= 0 || isNaN(newBudget)) {
        getElement("budgetError").textContent = "Please enter a valid budget.";
        return;
    }

    monthlyBudget = newBudget;
    localStorage.setItem(BUDGET_KEY, monthlyBudget);
    updateBudget();
    getElement("budgetModal").classList.remove("open");
    showMessage("Budget updated!");
});

// Export transactions as a CSV file
getElement("exportBtn").addEventListener("click", function () {
    if (transactions.length === 0) {
        showMessage("No transactions to export.");
        return;
    }

    let csv = "Date,Description,Type,Category,Amount\n";
    for (let i = 0; i < transactions.length; i++) {
        const item = transactions[i];
        csv += `${item.date},${item.description},${item.type},${item.category},${item.amount}\n`;
    }

    const file = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "ledger-transactions.csv";
    link.click();
    URL.revokeObjectURL(link.href);
});

// Delete all saved transactions
getElement("clearAllBtn").addEventListener("click", function () {
    if (transactions.length > 0 && confirm("Are you sure you want to clear all transactions?")) {
        transactions = [];
        saveTransactions();
        clearForm();
        updatePage();
        showMessage("All transactions cleared.");
    }
});

// Buttons that scroll to the transaction form
getElement("jumpToForm").addEventListener("click", function () {
    getElement("quickAdd").scrollIntoView({ behavior: "smooth" });
});
getElement("emptyAddBtn").addEventListener("click", function () {
    getElement("quickAdd").scrollIntoView({ behavior: "smooth" });
});

// Change light and dark theme
getElement("themeToggle").addEventListener("click", function () {
    document.body.classList.toggle("dark");
    const theme = document.body.classList.contains("dark") ? "dark" : "light";
    localStorage.setItem("ledger.theme.v1", theme);
});
if (localStorage.getItem("ledger.theme.v1") === "dark") {
    document.body.classList.add("dark");
}

// Mobile menu
getElement("mobileMenu").addEventListener("click", function () {
    getElement("sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-link").forEach(function (link) {
    link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(function (item) {
            item.classList.toggle("active", item === link);
        });
        getElement("pageBreadcrumb").textContent = link.textContent.trim();
        getElement("sidebar").classList.remove("open");
    });
});

// Start the application
loadTransactions();
clearForm();
updatePage();
