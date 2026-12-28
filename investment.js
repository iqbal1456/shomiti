
/* =========================================================
   BATSORIK COOPERATIVE SOCIETY ERP
   INVESTMENT & FUND MANAGEMENT
   COMPLETE UPDATED VERSION
   Bangla + English

   FEATURES:
   1. Account Add / Edit / Delete
   2. Account Active / Inactive
   3. Opening Balance / Current Balance
   4. Savings Integration (Society Cash only)
   5. Fund Transfer
   6. Transfer Cancel / Delete
   7. Account Statement / Print
   8. Loan Disbursement Integration
   9. Loan Repayment Integration
   10. Total Current Balance = All Active Accounts
========================================================= */

(() => {
  "use strict";

  // =======================================================
  // 1. STORAGE
  // =======================================================

  const STORAGE_KEY = "batsorik-erp-fund-accounts";
  const TRANSFER_KEY = "batsorik-erp-fund-transfers";
  const LOAN_DISBURSEMENT_KEY =
    "batsorik-erp-loan-disbursements";
  const LOAN_REPAYMENT_KEY =
    "batsorik-erp-loan-repayments";

  const CASH_ID = "FUND-CASH-001";

  let accounts = loadData(STORAGE_KEY);
  let transfers = loadData(TRANSFER_KEY);

  let editingId = null;
  let pageContainer = null;

  // =======================================================
  // 2. STORAGE FUNCTIONS
  // =======================================================

  function loadData(key) {
    try {
      const data = JSON.parse(
        localStorage.getItem(key) || "[]"
      );

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Storage read error:", key, error);
      return [];
    }
  }

  function saveAccounts() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(accounts)
    );
  }

  function saveTransfers() {
    localStorage.setItem(
      TRANSFER_KEY,
      JSON.stringify(transfers)
    );
  }

  function getLoanDisbursements() {
    return loadData(LOAN_DISBURSEMENT_KEY);
  }

  function getLoanRepayments() {
    return loadData(LOAN_REPAYMENT_KEY);
  }

  // =======================================================
  // 3. LANGUAGE
  // =======================================================

  function isEnglish() {
    return localStorage.getItem("erp-language") === "en";
  }

  function tr(bn, en) {
    return isEnglish() ? en : bn;
  }

  // =======================================================
  // 4. COMMON FUNCTIONS
  // =======================================================

  function today() {
    const date = new Date();

    return (
      date.getFullYear() + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0")
    );
  }

  function money(value) {
    const amount = Number(value || 0);

    return amount.toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[char]
    );
  }

  function makeId(prefix) {
    return (
      prefix + "-" +
      Date.now() + "-" +
      Math.random().toString(36).slice(2, 8)
    );
  }

  function getAccount(id) {
    return accounts.find(account => account.id === id);
  }

  function validAmount(value) {
    const amount = Number(value);

    return Number.isFinite(amount) && amount > 0;
  }

  function accountTypeLabel(type) {
    const types = {
      cash: tr("নগদ", "Cash"),
      bank: tr("ব্যাংক", "Bank"),
      shop: tr("দোকান", "Shop"),
      business: tr("ব্যবসা", "Business"),
      other: tr("অন্যান্য", "Other")
    };

    return types[type] || type;
  }

  // =======================================================
  // 5. DEFAULT CASH ACCOUNT
  // =======================================================

  function ensureCashAccount() {
    let cash = getAccount(CASH_ID);

    if (!cash) {
      cash = {
        id: CASH_ID,
        name: "সমিতির নগদ",
        type: "cash",
        openingBalance: 0,
        openingDate: today(),
        note: "",
        active: true,
        createdAt: new Date().toISOString()
      };

      accounts.unshift(cash);
      saveAccounts();
    }

    return cash;
  }

  // =======================================================
  // 6. SAVINGS INTEGRATION
  // =======================================================

  function getSavingsBalance() {
    if (
      typeof window.getSavingsTotalForFund !== "function"
    ) {
      return 0;
    }

    try {
      const value = Number(
        window.getSavingsTotalForFund()
      );

      return Number.isFinite(value) ? value : 0;
    } catch (error) {
      console.error("Savings balance error:", error);
      return 0;
    }
  }

  // =======================================================
  // 7. VALID TRANSACTIONS
  // =======================================================

  function getValidTransfers() {
    return transfers.filter(
      item => item.status !== "cancelled"
    );
  }

  function getValidLoanDisbursements() {
    return getLoanDisbursements().filter(item => {
      const amount = Number(item.amount || 0);

      return (
        item.status !== "cancelled" &&
        item.status !== "reversed" &&
        item.accountId &&
        Number.isFinite(amount) &&
        amount > 0
      );
    });
  }

  function getValidLoanRepayments() {
    return getLoanRepayments().filter(item => {
      const amount = Number(item.amount || 0);

      return (
        item.status !== "cancelled" &&
        item.status !== "reversed" &&
        item.accountId &&
        Number.isFinite(amount) &&
        amount > 0
      );
    });
  }

  // =======================================================
  // 8. ACCOUNT BALANCE
  // =======================================================

  function getAccountBalance(accountId) {
    const account = getAccount(accountId);

    if (!account) return 0;

    let balance = Number(account.openingBalance || 0);

    // Savings only affects Society Cash.
    if (accountId === CASH_ID) {
      balance += getSavingsBalance();
    }

    // Fund Transfers.
    getValidTransfers().forEach(item => {
      const amount = Number(item.amount || 0);

      if (item.fromId === accountId) {
        balance -= amount;
      }

      if (item.toId === accountId) {
        balance += amount;
      }
    });

    // Loan Disbursement = Money goes out.
    getValidLoanDisbursements().forEach(item => {
      if (item.accountId === accountId) {
        balance -= Number(item.amount || 0);
      }
    });

    // Loan Repayment = Money comes in.
    getValidLoanRepayments().forEach(item => {
      if (item.accountId === accountId) {
        balance += Number(item.amount || 0);
      }
    });

    return balance;
  }

  // =======================================================
  // 9. TOTAL BALANCES
  // =======================================================

  function getTotalCurrentBalance() {
    // Total of all ACTIVE fund accounts.
    return accounts
      .filter(account => account.active !== false)
      .reduce((total, account) => {
        return total + getAccountBalance(account.id);
      }, 0);
  }

  function getTotalOpeningBalance() {
    return accounts
      .filter(account => account.active !== false)
      .reduce((total, account) => {
        return total + Number(account.openingBalance || 0);
      }, 0);
  }

  function getTotalTransferredOut(accountId) {
    const targetId = accountId || CASH_ID;

    return getValidTransfers()
      .filter(item => item.fromId === targetId)
      .reduce((total, item) => {
        return total + Number(item.amount || 0);
      }, 0);
  }

  function getTotalTransferredIn(accountId) {
    const targetId = accountId || CASH_ID;

    return getValidTransfers()
      .filter(item => item.toId === targetId)
      .reduce((total, item) => {
        return total + Number(item.amount || 0);
      }, 0);
  }

  function getTotalLoanDisbursed(accountId) {
    return getValidLoanDisbursements()
      .filter(item => {
        return !accountId || item.accountId === accountId;
      })
      .reduce((total, item) => {
        return total + Number(item.amount || 0);
      }, 0);
  }

  function getTotalLoanRepaid(accountId) {
    return getValidLoanRepayments()
      .filter(item => {
        return !accountId || item.accountId === accountId;
      })
      .reduce((total, item) => {
        return total + Number(item.amount || 0);
      }, 0);
  }

  // =======================================================
  // 10. NOTIFICATION
  // =======================================================

  function notify(message) {
    let box = document.getElementById("fund-notification");

    if (!box) {
      box = document.createElement("div");
      box.id = "fund-notification";

      box.style.cssText = `
        position:fixed;
        right:20px;
        bottom:20px;
        z-index:99999;
        max-width:calc(100% - 40px);
        padding:13px 20px;
        border-radius:9px;
        background:#12386b;
        color:white;
        font-size:14px;
        box-shadow:0 5px 20px rgba(0,0,0,.2);
      `;

      document.body.appendChild(box);
    }

    box.textContent = message;
    box.style.display = "block";

    clearTimeout(box._timer);

    box._timer = setTimeout(() => {
      box.style.display = "none";
    }, 3000);
  }

  // =======================================================
  // 11. BALANCE REFRESH / SYNC
  // =======================================================

  function notifyBalanceChanged() {
    window.dispatchEvent(
      new CustomEvent("batsorik-fund-balance-changed", {
        detail: {
          cashBalance: getAccountBalance(CASH_ID),
          totalCurrentBalance: getTotalCurrentBalance()
        }
      })
    );

    if (typeof window.refreshDashboard === "function") {
      window.refreshDashboard();
    }
  }

  function refreshInvestmentBalance() {
    if (pageContainer && pageContainer.isConnected) {
      renderInvestmentPage(pageContainer);
    }

    notifyBalanceChanged();
  }

  // =======================================================
  // 12. ACCOUNT FORM RESET
  // =======================================================

  function resetAccountForm() {
    editingId = null;

    const form = document.getElementById("fund-account-form");
    if (form) form.reset();

    const title = document.getElementById("fund-form-title");
    if (title) {
      title.textContent = tr(
        "নতুন হিসাব যোগ করুন",
        "Add New Account"
      );
    }

    const button = document.getElementById("fund-account-submit");
    if (button) {
      button.textContent = tr(
        "হিসাব সংরক্ষণ করুন",
        "Save Account"
      );
    }

    const date = document.getElementById("fund-opening-date");
    if (date) date.value = today();

    const balance = document.getElementById("fund-opening-balance");
    if (balance) balance.value = "0";
  }

  // =======================================================
  // 13. SAVE ACCOUNT
  // =======================================================

  function handleAccountSubmit(event) {
    event.preventDefault();

    const name = document
      .getElementById("fund-account-name").value.trim();

    const type = document
      .getElementById("fund-account-type").value;

    const openingBalance = Number(
      document.getElementById("fund-opening-balance").value
    );

    const openingDate =
      document.getElementById("fund-opening-date").value || today();

    const note = document
      .getElementById("fund-account-note").value.trim();

    if (!name) {
      notify(tr("হিসাবের নাম লিখুন", "Enter account name"));
      return;
    }

    if (
      !Number.isFinite(openingBalance) ||
      openingBalance < 0
    ) {
      notify(
        tr(
          "সঠিক Opening Balance লিখুন",
          "Enter a valid opening balance"
        )
      );
      return;
    }

    if (editingId) {
      const account = getAccount(editingId);
      if (!account) return;

      account.name = name;
      account.type = type;
      account.openingBalance = openingBalance;
      account.openingDate = openingDate;
      account.note = note;

      saveAccounts();

      notify(
        tr(
          "হিসাব সফলভাবে আপডেট হয়েছে",
          "Account updated successfully"
        )
      );
    } else {
      accounts.push({
        id: makeId("FUND"),
        name,
        type,
        openingBalance,
        openingDate,
        note,
        active: true,
        createdAt: new Date().toISOString()
      });

      saveAccounts();

      notify(
        tr("নতুন হিসাব যোগ হয়েছে", "New account added")
      );
    }

    resetAccountForm();
    refreshInvestmentBalance();
  }

  // =======================================================
  // 14. EDIT ACCOUNT
  // =======================================================

  function editAccount(id) {
    const account = getAccount(id);
    if (!account) return;

    if (id === CASH_ID) {
      notify(
        tr(
          "সমিতির নগদ হিসাবের নাম ও ধরন পরিবর্তন করা যাবে না",
          "The default cash account name and type cannot be changed"
        )
      );
      return;
    }

    editingId = id;

    document.getElementById("fund-account-name").value =
      account.name;

    document.getElementById("fund-account-type").value =
      account.type;

    document.getElementById("fund-opening-balance").value =
      account.openingBalance;

    document.getElementById("fund-opening-date").value =
      account.openingDate || today();

    document.getElementById("fund-account-note").value =
      account.note || "";

    document.getElementById("fund-form-title").textContent =
      tr("হিসাব সম্পাদনা করুন", "Edit Account");

    document.getElementById("fund-account-submit").textContent =
      tr("পরিবর্তন সংরক্ষণ করুন", "Update Account");

    document.getElementById("fund-account-name").focus();
  }

  // =======================================================
  // 15. ACCOUNT ACTIVE / INACTIVE
  // =======================================================

  function toggleAccount(id) {
    const account = getAccount(id);

    if (!account || id === CASH_ID) return;

    account.active = account.active === false;

    saveAccounts();

    notify(
      account.active
        ? tr("হিসাব চালু করা হয়েছে", "Account activated")
        : tr("হিসাব বন্ধ করা হয়েছে", "Account deactivated")
    );

    refreshInvestmentBalance();
  }

  // =======================================================
  // 16. ACCOUNT DELETE PROTECTION
  // =======================================================

  function deleteAccount(id) {
    if (id === CASH_ID) {
      notify(
        tr(
          "সমিতির নগদ হিসাব মুছে ফেলা যাবে না",
          "The Society Cash account cannot be deleted"
        )
      );
      return;
    }

    const account = getAccount(id);
    if (!account) return;

    const relatedDisbursements =
      getLoanDisbursements().filter(
        item => item.accountId === id
      );

    const relatedRepayments =
      getLoanRepayments().filter(
        item => item.accountId === id
      );

    if (
      relatedDisbursements.length > 0 ||
      relatedRepayments.length > 0
    ) {
      notify(
        tr(
          "এই হিসাবে ঋণের লেনদেন রয়েছে। তাই Delete করা যাবে না। প্রয়োজনে Inactive করুন।",
          "This account has loan transactions. It cannot be deleted. Deactivate it instead."
        )
      );
      return;
    }

    const relatedTransfers = transfers.filter(
      item => item.fromId === id || item.toId === id
    );

    const confirmed = confirm(
      tr(
        `আপনি কি "${account.name}" হিসাবটি এবং এর সংশ্লিষ্ট ${relatedTransfers.length}টি Transfer স্থায়ীভাবে মুছে ফেলতে চান?`,
        `Permanently delete "${account.name}" and its ${relatedTransfers.length} related transfers?`
      )
    );

    if (!confirmed) return;

    accounts = accounts.filter(item => item.id !== id);

    transfers = transfers.filter(
      item => item.fromId !== id && item.toId !== id
    );

    saveAccounts();
    saveTransfers();

    if (editingId === id) resetAccountForm();

    notify(
      tr(
        "হিসাব ও সংশ্লিষ্ট লেনদেন মুছে ফেলা হয়েছে",
        "Account and related transfers deleted"
      )
    );

    refreshInvestmentBalance();
  }

  // =======================================================
  // 17. FUND TRANSFER
  // =======================================================

  function handleTransferSubmit(event) {
    event.preventDefault();

    const fromId = document.getElementById("fund-from").value;
    const toId = document.getElementById("fund-to").value;

    const amount = Number(
      document.getElementById("fund-transfer-amount").value
    );

    const date =
      document.getElementById("fund-transfer-date").value || today();

    const note = document
      .getElementById("fund-transfer-note").value.trim();

    if (!fromId || !toId) {
      notify(tr("উভয় হিসাব নির্বাচন করুন", "Select both accounts"));
      return;
    }

    if (fromId === toId) {
      notify(
        tr(
          "একই হিসাবে Transfer করা যাবে না",
          "Cannot transfer to the same account"
        )
      );
      return;
    }

    if (!validAmount(amount)) {
      notify(
        tr("সঠিক টাকার পরিমাণ লিখুন", "Enter a valid amount")
      );
      return;
    }

    const fromAccount = getAccount(fromId);
    const toAccount = getAccount(toId);

    if (!fromAccount || !toAccount) {
      notify(tr("হিসাব পাওয়া যায়নি", "Account not found"));
      return;
    }

    if (
      fromAccount.active === false ||
      toAccount.active === false
    ) {
      notify(
        tr(
          "Inactive হিসাব দিয়ে Transfer করা যাবে না",
          "Inactive accounts cannot be used for transfers"
        )
      );
      return;
    }

    const availableBalance = getAccountBalance(fromId);

    if (amount > availableBalance) {
      notify(
        tr(
          "পর্যাপ্ত ব্যালেন্স নেই। বর্তমান ব্যালেন্স: ",
          "Insufficient balance. Current balance: "
        ) + money(availableBalance)
      );
      return;
    }

    transfers.unshift({
      id: makeId("TR"),
      fromId,
      toId,
      amount,
      date,
      note,
      status: "completed",
      createdAt: new Date().toISOString()
    });

    saveTransfers();

    document.getElementById("fund-transfer-form").reset();
    document.getElementById("fund-transfer-date").value = today();

    notify(
      tr(
        "টাকা সফলভাবে Transfer হয়েছে",
        "Transfer completed successfully"
      )
    );

    refreshInvestmentBalance();
  }

  // =======================================================
  // 18. CANCEL TRANSFER
  // =======================================================

  function cancelTransfer(id) {
    const transfer = transfers.find(item => item.id === id);

    if (!transfer || transfer.status === "cancelled") return;

    if (!confirm(
      tr(
        "আপনি কি এই Transfer বাতিল করতে চান? ব্যালেন্স পুনরায় হিসাব হবে।",
        "Cancel this transfer? Balances will be recalculated."
      )
    )) return;

    transfer.status = "cancelled";
    transfer.cancelledAt = new Date().toISOString();

    saveTransfers();

    notify(tr("Transfer বাতিল হয়েছে", "Transfer cancelled"));
    refreshInvestmentBalance();
  }

  // =======================================================
  // 19. DELETE TRANSFER
  // =======================================================

  function deleteTransfer(id) {
    const transfer = transfers.find(item => item.id === id);
    if (!transfer) return;

    if (!confirm(
      tr(
        "এই Transfer স্থায়ীভাবে মুছে ফেলতে চান?",
        "Permanently delete this transfer?"
      )
    )) return;

    transfers = transfers.filter(item => item.id !== id);
    saveTransfers();

    notify(
      tr(
        "Transfer স্থায়ীভাবে মুছে ফেলা হয়েছে",
        "Transfer permanently deleted"
      )
    );

    refreshInvestmentBalance();
  }

  // =======================================================
  // 20. ACCOUNT STATEMENT
  // =======================================================

  function showAccountStatement(id) {
    const account = getAccount(id);
    if (!account) return;

    const rows = [];

    // Opening Balance
    rows.push({
      date: account.openingDate || "",
      sortDate: account.openingDate || "",
      createdAt: account.createdAt || "",
      description: tr(
        "প্রারম্ভিক ব্যালেন্স",
        "Opening Balance"
      ),
      credit: Number(account.openingBalance || 0),
      debit: 0,
      type: "opening"
    });

    // Transfer Transactions
    getValidTransfers()
      .filter(item => item.fromId === id || item.toId === id)
      .forEach(item => {
        const incoming = item.toId === id;
        const otherAccount = getAccount(
          incoming ? item.fromId : item.toId
        );

        const amount = Number(item.amount || 0);

        rows.push({
          date: item.date || "",
          sortDate: item.date || "",
          createdAt: item.createdAt || "",
          description:
            (incoming
              ? tr("Transfer In: ", "Transfer In: ")
              : tr("Transfer Out: ", "Transfer Out: ")) +
            (
              otherAccount?.name ||
              tr("মুছে ফেলা হিসাব", "Deleted Account")
            ),
          credit: incoming ? amount : 0,
          debit: incoming ? 0 : amount,
          note: item.note || "",
          type: "transfer"
        });
      });

    // Loan Disbursements = Debit
    getValidLoanDisbursements()
      .filter(item => item.accountId === id)
      .forEach(item => {
        rows.push({
          date: item.date || "",
          sortDate: item.date || "",
          createdAt: item.createdAt || "",
          description: tr("ঋণ বিতরণ", "Loan Disbursement"),
          credit: 0,
          debit: Number(item.amount || 0),
          note: item.note || item.description || "",
          type: "loan-disbursement",
          loanId: item.loanId || "",
          loanNumber: item.loanNumber || ""
        });
      });

    // Loan Repayments = Credit
    getValidLoanRepayments()
      .filter(item => item.accountId === id)
      .forEach(item => {
        rows.push({
          date: item.date || "",
          sortDate: item.date || "",
          createdAt: item.createdAt || "",
          description: tr("ঋণ আদায়", "Loan Repayment"),
          credit: Number(item.amount || 0),
          debit: 0,
          note: item.note || "",
          type: "loan-repayment",
          loanId: item.loanId || "",
          loanNumber: item.loanNumber || "",
          repaymentType: item.repaymentType || ""
        });
      });

    // Current Savings Adjustment
    if (id === CASH_ID) {
      const savings = getSavingsBalance();

      if (savings !== 0) {
        rows.push({
          date: today(),
          sortDate: "9999-12-31",
          createdAt: "9999",
          description: tr(
            "বর্তমান সঞ্চয় সমন্বয়",
            "Current Savings Adjustment"
          ),
          credit: savings > 0 ? savings : 0,
          debit: savings < 0 ? Math.abs(savings) : 0,
          type: "savings"
        });
      }
    }

    // Sort transactions; Opening Balance first.
    const openingRow = rows.shift();

    rows.sort((a, b) => {
      const dateCompare = String(a.sortDate || "")
        .localeCompare(String(b.sortDate || ""));

      if (dateCompare !== 0) return dateCompare;

      return String(a.createdAt || "")
        .localeCompare(String(b.createdAt || ""));
    });

    rows.unshift(openingRow);

    // Running Balance
    let runningBalance = 0;

    rows.forEach(row => {
      runningBalance += Number(row.credit || 0);
      runningBalance -= Number(row.debit || 0);
      row.balance = runningBalance;
    });

    const oldModal = document.getElementById(
      "fund-statement-modal"
    );

    if (oldModal) oldModal.remove();

    const modal = document.createElement("div");
    modal.id = "fund-statement-modal";
    modal.className = "fund-statement-overlay";

    modal.innerHTML = `
      <div class="fund-statement-box">

        <div class="fund-statement-header">
          <div>
            <h2>${tr("হিসাবের Statement", "Account Statement")}</h2>
            <strong>${escapeHTML(account.name)}</strong>
            <small>${escapeHTML(accountTypeLabel(account.type))}</small>
          </div>

          <button type="button" id="fund-statement-close"
            class="fund-secondary">
            ${tr("বন্ধ করুন", "Close")}
          </button>
        </div>

        <div class="fund-statement-summary">
          <div>
            <span>${tr("Opening Balance", "Opening Balance")}</span>
            <strong>৳ ${money(account.openingBalance)}</strong>
          </div>

          <div>
            <span>${tr("Current Balance", "Current Balance")}</span>
            <strong>৳ ${money(getAccountBalance(id))}</strong>
          </div>
        </div>

        <div class="fund-table-wrap">
          <table class="fund-table fund-statement-table">
            <thead>
              <tr>
                <th>${tr("তারিখ", "Date")}</th>
                <th>${tr("বিবরণ", "Description")}</th>
                <th>${tr("জমা", "Credit")}</th>
                <th>${tr("খরচ", "Debit")}</th>
                <th>${tr("ব্যালেন্স", "Balance")}</th>
              </tr>
            </thead>

            <tbody>
              ${rows.map(row => `
                <tr>
                  <td>${escapeHTML(row.date)}</td>

                  <td>
                    ${escapeHTML(row.description)}

                    ${
                      row.loanNumber
                        ? `<small class="fund-note">
                            ${tr("Loan No: ", "Loan No: ")}
                            ${escapeHTML(row.loanNumber)}
                           </small>`
                        : ""
                    }

                    ${
                      row.note
                        ? `<small class="fund-note">
                            ${escapeHTML(row.note)}
                           </small>`
                        : ""
                    }
                  </td>

                  <td class="fund-credit">
                    ${row.credit ? money(row.credit) : "-"}
                  </td>

                  <td class="fund-debit">
                    ${row.debit ? money(row.debit) : "-"}
                  </td>

                  <td><strong>${money(row.balance)}</strong></td>
                </tr>
              `).join("")}
            </tbody>

            <tfoot>
              <tr>
                <th colspan="2">
                  ${tr("সর্বশেষ ব্যালেন্স", "Closing Balance")}
                </th>
                <th></th>
                <th></th>
                <th>${money(getAccountBalance(id))}</th>
              </tr>
            </tfoot>
          </table>
        </div>

        <div class="fund-statement-footer">
          <button type="button" id="fund-statement-print"
            class="fund-primary">
            ${tr("Statement Print করুন", "Print Statement")}
          </button>
        </div>

      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#fund-statement-close")
      .addEventListener("click", () => modal.remove());

    modal.addEventListener("click", event => {
      if (event.target === modal) modal.remove();
    });

    modal.querySelector("#fund-statement-print")
      .addEventListener("click", () => {
        const printWindow = window.open("", "_blank");

        if (!printWindow) {
          notify(
            tr(
              "Print করার জন্য Popup অনুমতি দিন",
              "Allow popups to print"
            )
          );
          return;
        }

        const content = modal
          .querySelector(".fund-statement-box")
          .innerHTML;

        printWindow.document.open();

        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <title>${escapeHTML(account.name)} Statement</title>

            <style>
              body {
                font-family:Arial,sans-serif;
                padding:20px;
                color:#1e293b;
              }

              h2 { color:#12386b; }

              .fund-statement-header {
                display:flex;
                justify-content:space-between;
                margin-bottom:20px;
              }

              .fund-statement-summary {
                display:flex;
                gap:30px;
                padding:15px;
                background:#eff6ff;
                margin-bottom:20px;
              }

              .fund-statement-summary span {
                display:block;
                color:#64748b;
                font-size:12px;
              }

              .fund-statement-summary strong {
                display:block;
                margin-top:6px;
                font-size:18px;
              }

              table {
                width:100%;
                border-collapse:collapse;
                margin-top:15px;
              }

              th,td {
                border:1px solid #ddd;
                padding:9px;
                text-align:left;
                font-size:12px;
              }

              th { background:#f1f5f9; }
              .fund-credit { color:#15803d; }
              .fund-debit { color:#dc2626; }

              .fund-note {
                display:block;
                font-size:10px;
                color:#64748b;
              }

              button { display:none !important; }

              @media print {
                body { padding:0; }
              }
            </style>
          </head>

          <body>${content}</body>
          </html>
        `);

        printWindow.document.close();
        printWindow.focus();

        setTimeout(() => printWindow.print(), 300);
      });
  }

  // =======================================================
  // 21. ACCOUNT TABLE
  // =======================================================

  function renderAccountTable() {
    const searchInput = document.getElementById("fund-search");

    const search = searchInput
      ? searchInput.value.toLowerCase().trim()
      : "";

    const list = accounts.filter(account => {
      return (
        String(account.name || "").toLowerCase().includes(search) ||
        String(accountTypeLabel(account.type))
          .toLowerCase().includes(search)
      );
    });

    const tbody = document.getElementById("fund-account-list");
    if (!tbody) return;

    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center;padding:25px">
            ${tr("কোনো হিসাব পাওয়া যায়নি", "No account found")}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(account => {
      const balance = getAccountBalance(account.id);

      const status = account.active === false
        ? `<span class="fund-status inactive">
             ${tr("বন্ধ", "Inactive")}
           </span>`
        : `<span class="fund-status active">
             ${tr("চালু", "Active")}
           </span>`;

      const actions = `
        <button type="button" class="fund-action statement"
          data-action="account-statement"
          data-id="${escapeHTML(account.id)}">
          Statement
        </button>

        ${
          account.id === CASH_ID
            ? `<span class="fund-default">
                 ${tr("মূল হিসাব", "Default")}
               </span>`
            : `
              <button type="button" class="fund-action edit"
                data-action="edit-account"
                data-id="${escapeHTML(account.id)}">
                Edit
              </button>

              <button type="button" class="fund-action toggle"
                data-action="toggle-account"
                data-id="${escapeHTML(account.id)}">
                ${
                  account.active === false
                    ? tr("চালু", "Activate")
                    : tr("বন্ধ", "Deactivate")
                }
              </button>

              <button type="button" class="fund-action delete"
                data-action="delete-account"
                data-id="${escapeHTML(account.id)}">
                Delete
              </button>
            `
        }
      `;

      return `
        <tr>
          <td>
            <strong>${escapeHTML(account.name)}</strong>
            ${
              account.note
                ? `<small class="fund-note">
                     ${escapeHTML(account.note)}
                   </small>`
                : ""
            }
          </td>

          <td>${escapeHTML(accountTypeLabel(account.type))}</td>
          <td>${money(account.openingBalance)}</td>
          <td><strong>${money(balance)}</strong></td>
          <td>${status}</td>
          <td><div class="fund-actions">${actions}</div></td>
        </tr>
      `;
    }).join("");
  }

  // =======================================================
  // 22. TRANSFER HISTORY
  // =======================================================

  function renderTransferHistory() {
    const tbody = document.getElementById("fund-transfer-list");
    if (!tbody) return;

    if (!transfers.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center;padding:25px">
            ${tr("কোনো Transfer History নেই", "No transfer history")}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = transfers.map(item => {
      const from = getAccount(item.fromId);
      const to = getAccount(item.toId);
      const cancelled = item.status === "cancelled";

      return `
        <tr class="${cancelled ? "fund-cancelled-row" : ""}">
          <td>${escapeHTML(item.date || "")}</td>

          <td>
            ${escapeHTML(
              from?.name || tr("মুছে ফেলা হিসাব", "Deleted account")
            )}
          </td>

          <td>
            ${escapeHTML(
              to?.name || tr("মুছে ফেলা হিসাব", "Deleted account")
            )}
          </td>

          <td><strong>${money(item.amount)}</strong></td>
          <td>${escapeHTML(item.note || "-")}</td>

          <td>
            ${
              cancelled
                ? `<span class="fund-status inactive">
                     ${tr("বাতিল", "Cancelled")}
                   </span>`
                : `<span class="fund-status active">
                     ${tr("সম্পন্ন", "Completed")}
                   </span>`
            }
          </td>

          <td>
            <div class="fund-actions">
              ${
                !cancelled
                  ? `<button type="button"
                       class="fund-action toggle"
                       data-action="cancel-transfer"
                       data-id="${escapeHTML(item.id)}">
                       ${tr("বাতিল", "Cancel")}
                     </button>`
                  : ""
              }

              <button type="button"
                class="fund-action delete"
                data-action="delete-transfer"
                data-id="${escapeHTML(item.id)}">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  // =======================================================
  // 23. TRANSFER DROPDOWNS
  // =======================================================

  function renderTransferOptions() {
    const fromSelect = document.getElementById("fund-from");
    const toSelect = document.getElementById("fund-to");

    if (!fromSelect || !toSelect) return;

    const activeAccounts = accounts.filter(
      account => account.active !== false
    );

    const options = activeAccounts.map(account => `
      <option value="${escapeHTML(account.id)}">
        ${escapeHTML(account.name)}
      </option>
    `).join("");

    const placeholder = `
      <option value="">
        ${tr("হিসাব নির্বাচন করুন", "Select Account")}
      </option>
    `;

    fromSelect.innerHTML = placeholder + options;
    toSelect.innerHTML = placeholder + options;
  }

  // =======================================================
  // 24. SUMMARY
  // =======================================================

  function updateSummary() {
    const opening = document.getElementById("fund-total-opening");
    const current = document.getElementById("fund-total-current");
    const cash = document.getElementById("fund-cash-current");
    const count = document.getElementById("fund-account-count");

    if (opening) {
      opening.textContent = money(getTotalOpeningBalance());
    }

    if (current) {
      current.textContent = money(getTotalCurrentBalance());
    }

    if (cash) {
      cash.textContent = money(getAccountBalance(CASH_ID));
    }

    if (count) {
      count.textContent = accounts.filter(
        account => account.active !== false
      ).length;
    }
  }

  // =======================================================
  // 25. MAIN PAGE RENDER
  // =======================================================

  function renderInvestmentPage(container) {
    if (!container) return;

    pageContainer = container;
    ensureCashAccount();

    container.innerHTML = `
      <section class="fund-module">

        <div class="fund-header">
          <div>
            <div class="fund-kicker">BATSORIK ERP</div>

            <h2>
              ${tr(
                "বিনিয়োগ ও তহবিল ব্যবস্থাপনা",
                "Investment & Fund Management"
              )}
            </h2>

            <p>
              ${tr(
                "সমিতির নগদ, ব্যাংক ও অন্যান্য হিসাব পরিচালনা করুন",
                "Manage society cash, bank and other accounts"
              )}
            </p>
          </div>
        </div>

        <!-- SUMMARY -->

        <div class="fund-summary-grid">

          <div class="fund-summary-card">
            <span>${tr("মোট Opening Balance", "Total Opening Balance")}</span>
            <strong id="fund-total-opening">0.00</strong>
            <small>৳</small>
          </div>

          <div class="fund-summary-card highlight">
            <span>${tr("Total Current Balance", "Total Current Balance")}</span>
            <strong id="fund-total-current">0.00</strong>
            <small>৳</small>
          </div>

          <div class="fund-summary-card">
            <span>${tr("সমিতির নগদ", "Society Cash")}</span>
            <strong id="fund-cash-current">0.00</strong>
            <small>৳</small>
          </div>

        </div>

        <!-- ACCOUNT FORM -->

        <div class="fund-panel">

          <div class="fund-panel-heading">
            <h3 id="fund-form-title">
              ${tr("নতুন হিসাব যোগ করুন", "Add New Account")}
            </h3>
          </div>

          <form id="fund-account-form">

            <div class="fund-form-grid">

              <div class="fund-field">
                <label>${tr("হিসাবের নাম", "Account Name")} *</label>
                <input id="fund-account-name" type="text"
                  placeholder="${tr("হিসাবের নাম লিখুন", "Enter account name")}"
                  required>
              </div>

              <div class="fund-field">
                <label>${tr("হিসাবের ধরন", "Account Type")} *</label>

                <select id="fund-account-type" required>
                  <option value="cash">${tr("নগদ", "Cash")}</option>
                  <option value="bank">${tr("ব্যাংক", "Bank")}</option>
                  <option value="shop">${tr("দোকান", "Shop")}</option>
                  <option value="business">${tr("ব্যবসা", "Business")}</option>
                  <option value="other">${tr("অন্যান্য", "Other")}</option>
                </select>
              </div>

              <div class="fund-field">
                <label>${tr("Opening Balance", "Opening Balance")} (৳)</label>
                <input id="fund-opening-balance" type="number"
                  min="0" step="0.01" value="0" required>
              </div>

              <div class="fund-field">
                <label>${tr("তারিখ", "Date")}</label>
                <input id="fund-opening-date" type="date"
                  value="${today()}">
              </div>

              <div class="fund-field full">
                <label>${tr("বিবরণ", "Note")}</label>
                <textarea id="fund-account-note" rows="2"
                  placeholder="${tr("প্রয়োজনীয় তথ্য লিখুন", "Enter notes")}"></textarea>
              </div>

            </div>

            <div class="fund-form-buttons">
              <button type="submit" id="fund-account-submit"
                class="fund-primary">
                ${tr("হিসাব সংরক্ষণ করুন", "Save Account")}
              </button>

              <button type="button" id="fund-account-reset"
                class="fund-secondary">
                ${tr("রিসেট", "Reset")}
              </button>
            </div>

          </form>
        </div>

        <!-- ACCOUNT LIST -->

        <div class="fund-panel">

          <div class="fund-panel-heading">
            <h3>${tr("হিসাবের তালিকা", "Account List")}</h3>
            <span id="fund-account-count" class="fund-count">0</span>
          </div>

          <div class="fund-search">
            <input type="search" id="fund-search"
              placeholder="${tr("হিসাবের নাম দিয়ে খুঁজুন", "Search account name")}">
          </div>

          <div class="fund-table-wrap">
            <table class="fund-table">
              <thead>
                <tr>
                  <th>${tr("হিসাবের নাম", "Account Name")}</th>
                  <th>${tr("ধরন", "Type")}</th>
                  <th>${tr("Opening Balance", "Opening Balance")}</th>
                  <th>${tr("Current Balance", "Current Balance")}</th>
                  <th>${tr("অবস্থা", "Status")}</th>
                  <th>${tr("Action", "Action")}</th>
                </tr>
              </thead>
              <tbody id="fund-account-list"></tbody>
            </table>
          </div>

        </div>

        <!-- FUND TRANSFER -->

        <div class="fund-panel">

          <div class="fund-panel-heading">
            <h3>${tr("হিসাবের মধ্যে টাকা Transfer", "Fund Transfer")}</h3>
          </div>

          <form id="fund-transfer-form">

            <div class="fund-form-grid">

              <div class="fund-field">
                <label>${tr("যে হিসাব থেকে", "From Account")} *</label>
                <select id="fund-from" required></select>
              </div>

              <div class="fund-field">
                <label>${tr("যে হিসাবে", "To Account")} *</label>
                <select id="fund-to" required></select>
              </div>

              <div class="fund-field">
                <label>${tr("টাকার পরিমাণ", "Amount")} (৳) *</label>
                <input id="fund-transfer-amount" type="number"
                  min="0.01" step="0.01" required>
              </div>

              <div class="fund-field">
                <label>${tr("তারিখ", "Date")}</label>
                <input id="fund-transfer-date" type="date"
                  value="${today()}">
              </div>

              <div class="fund-field full">
                <label>${tr("বিবরণ", "Note")}</label>
                <textarea id="fund-transfer-note" rows="2"
                  placeholder="${tr("Transfer-এর কারণ লিখুন", "Transfer details")}"></textarea>
              </div>

            </div>

            <button type="submit" class="fund-primary">
              ${tr("টাকা Transfer করুন", "Transfer Money")}
            </button>

          </form>
        </div>

        <!-- TRANSFER HISTORY -->

        <div class="fund-panel">

          <div class="fund-panel-heading">
            <h3>Transfer History</h3>
          </div>

          <div class="fund-table-wrap">
            <table class="fund-table">
              <thead>
                <tr>
                  <th>${tr("তারিখ", "Date")}</th>
                  <th>${tr("যে হিসাব থেকে", "From")}</th>
                  <th>${tr("যে হিসাবে", "To")}</th>
                  <th>${tr("পরিমাণ", "Amount")}</th>
                  <th>${tr("বিবরণ", "Note")}</th>
                  <th>${tr("অবস্থা", "Status")}</th>
                  <th>${tr("Action", "Action")}</th>
                </tr>
              </thead>
              <tbody id="fund-transfer-list"></tbody>
            </table>
          </div>

        </div>

      </section>

      <style>
        .fund-module {
          color:#1e293b;
          font-family:inherit;
          width:100%;
        }

        .fund-header {
          background:linear-gradient(120deg,#12386b,#2563eb);
          color:white;
          padding:25px;
          border-radius:14px;
          margin-bottom:20px;
        }

        .fund-kicker {
          font-size:11px;
          letter-spacing:2px;
          opacity:.8;
          margin-bottom:6px;
        }

        .fund-header h2 {
          margin:0 0 8px;
          font-size:23px;
          color:white;
        }

        .fund-header p {
          margin:0;
          font-size:13px;
          opacity:.9;
        }

        .fund-summary-grid {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:15px;
          margin-bottom:20px;
        }

        .fund-summary-card {
          background:white;
          border:1px solid #e2e8f0;
          border-radius:12px;
          padding:18px;
          box-shadow:0 3px 12px rgba(0,0,0,.035);
        }

        .fund-summary-card span {
          display:block;
          font-size:12px;
          color:#64748b;
          margin-bottom:12px;
        }

        .fund-summary-card strong {
          display:block;
          font-size:22px;
          color:#12386b;
          overflow-wrap:anywhere;
        }

        .fund-summary-card small {
          color:#64748b;
        }

        .fund-summary-card.highlight {
          background:#eff6ff;
          border-color:#bfdbfe;
        }

        .fund-panel {
          background:white;
          border:1px solid #e2e8f0;
          border-radius:13px;
          padding:20px;
          margin-bottom:20px;
          box-shadow:0 3px 12px rgba(0,0,0,.035);
        }

        .fund-panel-heading {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:10px;
          margin-bottom:18px;
        }

        .fund-panel-heading h3 {
          margin:0;
          font-size:17px;
          color:#12386b;
        }

        .fund-count {
          background:#eff6ff;
          color:#1d4ed8;
          padding:5px 12px;
          border-radius:20px;
          font-size:12px;
        }

        .fund-form-grid {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:15px;
        }

        .fund-field {
          display:flex;
          flex-direction:column;
          gap:7px;
          min-width:0;
        }

        .fund-field.full {
          grid-column:1/-1;
        }

        .fund-field label {
          font-size:13px;
          font-weight:600;
          color:#334155;
        }

        .fund-field input,
        .fund-field select,
        .fund-field textarea,
        .fund-search input {
          width:100%;
          box-sizing:border-box;
          border:1px solid #cbd5e1;
          border-radius:8px;
          padding:11px 12px;
          font:inherit;
          font-size:14px;
          background:white;
          color:#1e293b;
          outline:none;
        }

        .fund-field input:focus,
        .fund-field select:focus,
        .fund-field textarea:focus,
        .fund-search input:focus {
          border-color:#2563eb;
          box-shadow:0 0 0 3px rgba(37,99,235,.1);
        }

        .fund-form-buttons {
          display:flex;
          flex-wrap:wrap;
          gap:10px;
          margin-top:17px;
        }

        .fund-primary,
        .fund-secondary,
        .fund-action {
          border:0;
          border-radius:8px;
          padding:10px 16px;
          cursor:pointer;
          font:inherit;
          font-size:13px;
          font-weight:600;
        }

        .fund-primary {
          background:#2563eb;
          color:white;
        }

        .fund-primary:hover {
          background:#1d4ed8;
        }

        .fund-secondary {
          background:#e2e8f0;
          color:#334155;
        }

        .fund-search {
          max-width:350px;
          margin-bottom:15px;
        }

        .fund-table-wrap {
          width:100%;
          overflow-x:auto;
        }

        .fund-table {
          width:100%;
          border-collapse:collapse;
          min-width:750px;
          font-size:13px;
        }

        .fund-table th {
          background:#f1f5f9;
          color:#334155;
          text-align:left;
          padding:12px;
          white-space:nowrap;
        }

        .fund-table td {
          border-bottom:1px solid #e2e8f0;
          padding:12px;
          vertical-align:middle;
        }

        .fund-table tr:hover td {
          background:#fafcff;
        }

        .fund-note {
          display:block;
          color:#64748b;
          font-size:11px;
          margin-top:4px;
        }

        .fund-status {
          display:inline-block;
          border-radius:20px;
          padding:5px 9px;
          font-size:11px;
          font-weight:600;
        }

        .fund-status.active {
          background:#dcfce7;
          color:#166534;
        }

        .fund-status.inactive {
          background:#fee2e2;
          color:#991b1b;
        }

        .fund-actions {
          display:flex;
          flex-wrap:wrap;
          gap:5px;
        }

        .fund-action {
          padding:6px 9px;
          font-size:11px;
        }

        .fund-action.edit,
        .fund-action.statement {
          background:#dbeafe;
          color:#1d4ed8;
        }

        .fund-action.toggle {
          background:#fef3c7;
          color:#92400e;
        }

        .fund-action.delete {
          background:#fee2e2;
          color:#b91c1c;
        }

        .fund-default {
          color:#64748b;
          font-size:11px;
          padding:5px;
        }

        .fund-cancelled-row td {
          opacity:.6;
        }

        /* STATEMENT MODAL */

        .fund-statement-overlay {
          position:fixed;
          inset:0;
          background:rgba(15,23,42,.65);
          z-index:99998;
          display:flex;
          align-items:center;
          justify-content:center;
          padding:15px;
        }

        .fund-statement-box {
          background:white;
          width:100%;
          max-width:1050px;
          max-height:90vh;
          overflow:auto;
          border-radius:12px;
          padding:20px;
          color:#1e293b;
          box-shadow:0 15px 50px rgba(0,0,0,.25);
        }

        .fund-statement-header {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:15px;
          flex-wrap:wrap;
          margin-bottom:18px;
        }

        .fund-statement-header h2 {
          margin:0 0 7px;
          color:#12386b;
          font-size:21px;
        }

        .fund-statement-header strong {
          display:block;
          font-size:15px;
        }

        .fund-statement-header small {
          display:block;
          color:#64748b;
          margin-top:4px;
        }

        .fund-statement-summary {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:15px;
          margin-bottom:18px;
        }

        .fund-statement-summary > div {
          background:#eff6ff;
          border:1px solid #dbeafe;
          padding:15px;
          border-radius:9px;
        }

        .fund-statement-summary span {
          display:block;
          font-size:12px;
          color:#64748b;
          margin-bottom:7px;
        }

        .fund-statement-summary strong {
          font-size:20px;
          color:#12386b;
        }

        .fund-statement-table {
          min-width:650px;
        }

        .fund-credit {
          color:#15803d;
          font-weight:600;
        }

        .fund-debit {
          color:#dc2626;
          font-weight:600;
        }

        .fund-statement-table tfoot th {
          background:#eff6ff;
          color:#12386b;
        }

        .fund-statement-footer {
          display:flex;
          justify-content:flex-end;
          margin-top:18px;
        }

        @media(max-width:900px) {
          .fund-summary-grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
          }
        }

        @media(max-width:600px) {
          .fund-header {
            padding:19px;
          }

          .fund-header h2 {
            font-size:19px;
          }

          .fund-summary-grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
            gap:9px;
          }

          .fund-summary-card {
            padding:13px;
          }

          .fund-summary-card strong {
            font-size:17px;
          }

          .fund-panel {
            padding:14px;
          }

          .fund-form-grid {
            grid-template-columns:1fr;
          }

          .fund-field.full {
            grid-column:auto;
          }

          .fund-statement-box {
            padding:13px;
          }

          .fund-statement-header h2 {
            font-size:18px;
          }

          .fund-statement-summary {
            gap:8px;
          }

          .fund-statement-summary > div {
            padding:10px;
          }

          .fund-statement-summary strong {
            font-size:15px;
          }
        }
      </style>
    `;

    // =====================================================
    // EVENT LISTENERS
    // =====================================================

    container.querySelector("#fund-account-form")
      .addEventListener("submit", handleAccountSubmit);

    container.querySelector("#fund-transfer-form")
      .addEventListener("submit", handleTransferSubmit);

    container.querySelector("#fund-account-reset")
      .addEventListener("click", resetAccountForm);

    container.querySelector("#fund-search")
      .addEventListener("input", renderAccountTable);

    if (container._fundClickHandler) {
      container.removeEventListener(
        "click",
        container._fundClickHandler
      );
    }

    container._fundClickHandler = function(event) {
      const button = event.target.closest("[data-action]");

      if (!button || !container.contains(button)) return;

      const action = button.dataset.action;
      const id = button.dataset.id;

      if (action === "edit-account") editAccount(id);
      if (action === "toggle-account") toggleAccount(id);
      if (action === "delete-account") deleteAccount(id);
      if (action === "cancel-transfer") cancelTransfer(id);
      if (action === "delete-transfer") deleteTransfer(id);
      if (action === "account-statement") showAccountStatement(id);
    };

    container.addEventListener(
      "click",
      container._fundClickHandler
    );

    container.querySelector("#fund-opening-date").value = today();
    container.querySelector("#fund-transfer-date").value = today();

    renderTransferOptions();
    renderAccountTable();
    renderTransferHistory();
    updateSummary();
  }

  // =======================================================
  // 26. PUBLIC FUNCTIONS
  // =======================================================

  window.renderInvestmentPage = renderInvestmentPage;

  window.getFundAccountBalance = getAccountBalance;

  window.getFundTotalOpeningBalance = getTotalOpeningBalance;

  window.getFundTotalCurrentBalance = getTotalCurrentBalance;

  window.getFundAccounts = () => accounts;

  window.getFundTransfers = () => transfers;

  window.getFundLoanDisbursements = getLoanDisbursements;

  window.getFundLoanRepayments = getLoanRepayments;

  window.getFundTotalLoanDisbursed = getTotalLoanDisbursed;

  window.getFundTotalLoanRepaid = getTotalLoanRepaid;

  window.getFundTotalTransferredOut = getTotalTransferredOut;

  window.getFundTotalTransferredIn = getTotalTransferredIn;

  window.refreshInvestmentBalance = refreshInvestmentBalance;

  window.refreshInvestmentPage = refreshInvestmentBalance;

  // =======================================================
  // 27. INITIALIZE
  // =======================================================

  ensureCashAccount();
  notifyBalanceChanged();

})();
