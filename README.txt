LEDGER PRO - EASY VERSION

HOW TO RUN
1. Extract the ZIP file.
2. Open the extracted folder in VS Code.
3. Open main.html with Live Server.
4. Internet is needed for Google Fonts and the Chart.js graphs.

PROJECT FEATURES
- Add income and expense
- Edit and delete a transaction
- Search and filter transactions
- View monthly and all-time totals
- Set a monthly budget
- Save data in browser Local Storage
- Export transactions to CSV
- Light and dark theme

IMPORTANT JAVASCRIPT CONCEPTS USED
- Variables: const and let
- Functions: separate tasks into small parts
- Arrays: store all transactions
- Objects: store details of one transaction
- if-else: check conditions
- for loops: read transaction data
- Event listeners: respond to button clicks and form submit
- Local Storage: save data in the browser
- DOM: read and update HTML elements

MAIN FUNCTIONS TO EXPLAIN IN VIVA
- loadTransactions(): gets saved data from Local Storage.
- saveTransactions(): saves the array in Local Storage.
- calculateTotals(): adds income and expenses and calculates balance.
- displayTransactions(): shows the records in the table.
- updateDashboard(): updates the summary cards.
- updateBudget(): compares monthly spending with the budget.
- editTransaction(): puts an existing record back into the form.
- deleteTransaction(): removes a selected record.
- updateCharts(): displays category and monthly charts using Chart.js.

DATA STRUCTURE
Each transaction is a JavaScript object with these properties:
id, description, amount, date, type, category.
All transaction objects are stored inside one array named transactions.

STORAGE
The project uses Local Storage, so records remain saved in the same browser after refresh.
The original transaction storage key has been kept as ledger.transactions.v1.
