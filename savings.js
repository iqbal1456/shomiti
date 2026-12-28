
/* =========================================================
   BATSORIK SOMOBAY ERP
   COMPLETE SAVINGS MANAGEMENT
   MEMBER-WISE EXCEL SHEET
   BANGLA + ENGLISH
   INVESTMENT TRANSFER BALANCE FIXED
========================================================= */

(() => {
  "use strict";

  // =======================================================
  // STORAGE
  // =======================================================

  const STORAGE_KEY = "batsorik-erp-savings";
  const MEMBER_KEY = "batsorik-erp-members";
  const CASH_ACCOUNT_ID = "FUND-CASH-001";

  let transactions = loadTransactions();
  let activeScreen = "home";
  let pageContainer = null;

  // =======================================================
  // LANGUAGE
  // =======================================================

  function isEnglish() {
    return document.documentElement.lang === "en" ||
      localStorage.getItem("erp-language") === "en";
  }

  function tr(bn, en) {
    return isEnglish() ? en : bn;
  }

  // =======================================================
  // COMMON HELPERS
  // =======================================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function money(value) {
    return (Number(value) || 0).toLocaleString(
      isEnglish() ? "en-US" : "bn-BD",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    );
  }

  function todayLocal() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function makeId() {
    return "SAV-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function generateTransactionId() {
    const date = todayLocal().replace(/-/g, "");

    return "BS-TXN-" + date + "-" +
      Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function notify(message) {
    alert(message);
  }

  // =======================================================
  // LOAD AND SAVE TRANSACTIONS
  // =======================================================

  function loadTransactions() {
    try {
      const data = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      if (!Array.isArray(data)) return [];

      return data.map(item => ({
        ...item,
        id: item.id || makeId(),
        transactionId: item.transactionId || generateTransactionId(),
        amount: Number(item.amount) || 0
      }));

    } catch (error) {
      console.error("Savings loading error:", error);
      return [];
    }
  }

  function saveTransactions() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
  }

  // =======================================================
  // MEMBERS
  // =======================================================

  function getMembers() {
    try {
      const data = JSON.parse(
        localStorage.getItem(MEMBER_KEY) || "[]"
      );

      return Array.isArray(data) ? data : [];

    } catch (error) {
      console.error("Member loading error:", error);
      return [];
    }
  }

  function memberName(member) {
    return member?.name ||
      member?.memberName ||
      member?.fullName ||
      member?.member_name ||
      "";
  }

  function memberNumber(member) {
    return member?.memberNo ||
      member?.memberNumber ||
      member?.memberId ||
      member?.memberCode ||
      member?.member_no ||
      "";
  }

  function memberPhone(member) {
    return member?.phone ||
      member?.mobile ||
      member?.mobileNumber ||
      "";
  }

  function memberPassbook(member) {
    return member?.passbookNumber ||
      member?.passbook ||
      member?.passbookNo ||
      "";
  }

  function findMember(memberId) {
    return getMembers().find(member =>
      String(member.id) === String(memberId) ||
      String(memberNumber(member)) === String(memberId)
    );
  }

  function getMemberLabel(member) {
    const name = memberName(member);
    const number = memberNumber(member);

    return number ? `${name} (${number})` : name;
  }

  // =======================================================
  // SAVINGS CALCULATIONS
  // =======================================================

  function getMemberTransactions(memberId) {
    return transactions.filter(item =>
      String(item.memberId) === String(memberId)
    );
  }

  function getBalance(memberId) {
    return getMemberTransactions(memberId).reduce(
      (balance, item) => {
        const amount = Number(item.amount) || 0;

        return item.type === "deposit"
          ? balance + amount
          : balance - amount;

      }, 0
    );
  }

  function getTotalByType(type, memberId = null) {
    return transactions
      .filter(item =>
        item.type === type &&
        (
          memberId === null ||
          String(item.memberId) === String(memberId)
        )
      )
      .reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      );
  }

  // Raw savings = total member deposits - total member withdrawals.
  // Investment transfers must NOT be deducted here.
  function getTotalSavings() {
    return getTotalByType("deposit") -
      getTotalByType("withdraw");
  }

  // =======================================================
  // INVESTMENT TRANSFER INTEGRATION
  // =======================================================

  // Calculate net transfers involving Society Cash.
  //
  // Cash -> Other account: reduces Savings Current Balance.
  // Other account -> Cash: increases Savings Current Balance.
  // Cancelled transfers: ignored.
  //
  // Transfers between two non-cash accounts: ignored.

  function getNetCashTransfers() {
    if (typeof window.getFundTransfers !== "function") {
      return 0;
    }

    const transfers = window.getFundTransfers();

    if (!Array.isArray(transfers)) {
      return 0;
    }

    return transfers
      .filter(item => item.status !== "cancelled")
      .reduce((total, item) => {
        const amount = Number(item.amount) || 0;

        if (item.fromId === CASH_ACCOUNT_ID) {
          return total + amount;
        }

        if (item.toId === CASH_ACCOUNT_ID) {
          return total - amount;
        }

        return total;
      }, 0);
  }

  // Savings Current Balance after Investment transfers.
  function getCurrentSavingsBalance() {
    return getTotalSavings() - getNetCashTransfers();
  }

  // Synchronize Savings and Investment after a savings transaction.
  function syncFundBalance() {
    window.dispatchEvent(
      new CustomEvent("batsorik-savings-balance-changed", {
        detail: {
          totalSavings: getTotalSavings(),
          currentBalance: getCurrentSavingsBalance()
        }
      })
    );

    if (typeof window.refreshInvestmentBalance === "function") {
      window.refreshInvestmentBalance();
    }
  }

  // =======================================================
  // STYLES
  // =======================================================

  function ensureStyles() {
    if (document.getElementById("batsorik-savings-styles")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "batsorik-savings-styles";

    style.textContent = `
      .savings-wrap {
        width:100%;
        min-width:0;
      }

      .savings-heading {
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:12px;
        flex-wrap:wrap;
        margin-bottom:20px;
      }

      .savings-heading h2 {
        margin:0;
      }

      .savings-grid {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
        gap:15px;
        margin-bottom:20px;
      }

      .savings-card {
        background:var(--card-bg,#fff);
        border:1px solid var(--border-color,#e5e7eb);
        border-radius:12px;
        padding:18px;
        min-width:0;
      }

      .savings-card small {
        display:block;
        color:var(--text-muted,#64748b);
      }

      .savings-card strong {
        display:block;
        font-size:21px;
        margin-top:8px;
        overflow-wrap:anywhere;
      }

      .savings-panel {
        background:var(--card-bg,#fff);
        border:1px solid var(--border-color,#e5e7eb);
        border-radius:12px;
        padding:18px;
        margin-bottom:18px;
        min-width:0;
      }

      .savings-actions {
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        margin:15px 0;
      }

      .savings-btn {
        border:0;
        border-radius:7px;
        padding:10px 15px;
        cursor:pointer;
        background:#2563eb;
        color:white;
        font-size:14px;
      }

      .savings-btn.secondary {
        background:#475569;
      }

      .savings-btn.success {
        background:#15803d;
      }

      .savings-btn.danger {
        background:#dc2626;
      }

      .savings-btn:hover {
        opacity:.9;
      }

      .savings-field {
        margin-bottom:12px;
      }

      .savings-field label {
        display:block;
        font-weight:600;
        margin-bottom:6px;
      }

      .savings-field input,
      .savings-field select {
        width:100%;
        box-sizing:border-box;
        padding:10px;
        border:1px solid #cbd5e1;
        border-radius:7px;
        background:var(--input-bg,#fff);
        color:var(--text-color,inherit);
      }

      .savings-form-grid {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
        gap:14px;
      }

      .savings-table-wrap {
        width:100%;
        overflow-x:auto;
      }

      .savings-table {
        width:100%;
        min-width:750px;
        border-collapse:collapse;
      }

      .savings-table th,
      .savings-table td {
        border:1px solid #dbe2ea;
        padding:9px;
        text-align:left;
        white-space:nowrap;
      }

      .savings-table th {
        background:#eff6ff;
        color:#1e3a8a;
      }

      .savings-table input,
      .savings-table select {
        min-width:100px;
        max-width:160px;
        box-sizing:border-box;
        padding:7px;
        border:1px solid #cbd5e1;
        border-radius:5px;
      }

      .savings-muted {
        color:var(--text-muted,#64748b);
        font-size:13px;
      }

      .savings-empty {
        text-align:center;
        padding:25px;
        color:#64748b;
      }

      .savings-excel-note {
        padding:12px;
        background:#eff6ff;
        border-radius:8px;
        margin:12px 0;
        color:#1e40af;
        font-size:13px;
      }

      .savings-excel-table {
        min-width:1200px;
      }

      .savings-excel-table th {
        background:#dbeafe;
      }

      .savings-excel-table td {
        vertical-align:middle;
      }

      .savings-excel-table input {
        width:115px;
      }

      @media(max-width:600px) {
        .savings-panel {
          padding:12px;
        }

        .savings-btn {
          padding:9px 11px;
        }

        .savings-card strong {
          font-size:18px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // =======================================================
  // COMMON PAGE ELEMENTS
  // =======================================================

  function pageHeading(title) {
    return `
      <div class="savings-heading">
        <h2>${escapeHTML(title)}</h2>

        <button class="savings-btn secondary"
          data-action="home">
          ${tr("সঞ্চয় হোমে ফিরুন", "Back to Savings Home")}
        </button>
      </div>
    `;
  }

  function memberOptions(selected = "") {
    return `
      <option value="">
        ${tr("সদস্য নির্বাচন করুন", "Select Member")}
      </option>

      ${getMembers().map(member => `
        <option value="${escapeHTML(member.id)}"
          ${String(member.id) === String(selected) ? "selected" : ""}>
          ${escapeHTML(getMemberLabel(member))}
        </option>
      `).join("")}
    `;
  }

  // Current Savings Balance is displayed here.
  // Total Deposits and Total Withdrawals remain member transaction totals.

  function summaryCards() {
    return `
      <div class="savings-grid">

        <div class="savings-card">
          <small>${tr("মোট জমা", "Total Deposits")}</small>
          <strong>${money(getTotalByType("deposit"))}</strong>
        </div>

        <div class="savings-card">
          <small>${tr("মোট উত্তোলন", "Total Withdrawals")}</small>
          <strong>${money(getTotalByType("withdraw"))}</strong>
        </div>

        <div class="savings-card">
          <small>${tr("বর্তমান সঞ্চয় ব্যালেন্স", "Current Savings Balance")}</small>
          <strong>${money(getCurrentSavingsBalance())}</strong>
        </div>

        <div class="savings-card">
          <small>${tr("মোট সদস্য", "Total Members")}</small>
          <strong>${getMembers().length}</strong>
        </div>

      </div>
    `;
  }

  // =======================================================
  // MAIN PAGE RENDER
  // =======================================================

  function renderSavingsPage(container) {
    if (!container) return;

    pageContainer = container;

    ensureStyles();
    renderScreen();
  }

  function renderScreen() {
    if (!pageContainer) return;

    ensureStyles();

    // Always read latest saved transactions.
    transactions = loadTransactions();

    switch (activeScreen) {
      case "deposit":
        renderTransactionForm("deposit");
        break;

      case "withdraw":
        renderTransactionForm("withdraw");
        break;

      case "history":
        renderHistoryPage();
        break;

      case "statement":
        renderStatementPage();
        break;

      case "excel":
        renderExcelPage();
        break;

      default:
        renderHomePage();
    }
  }

  // =======================================================
  // HOME PAGE
  // =======================================================

  function renderHomePage() {
    pageContainer.innerHTML = `
      <div class="savings-wrap">

        ${pageHeading(tr(
          "সঞ্চয় ব্যবস্থাপনা",
          "Savings Management"
        ))}

        ${summaryCards()}

        <div class="savings-grid">

          <div class="savings-card">
            <h3>${tr("সঞ্চয় জমা", "Savings Deposit")}</h3>
            <p class="savings-muted">
              ${tr("সদস্যের সঞ্চয় জমা করুন", "Record member deposit")}
            </p>
            <button class="savings-btn success"
              data-action="deposit">
              ${tr("জমা করুন", "Deposit")}
            </button>
          </div>

          <div class="savings-card">
            <h3>${tr("সঞ্চয় উত্তোলন", "Savings Withdrawal")}</h3>
            <p class="savings-muted">
              ${tr("সদস্যের সঞ্চয় উত্তোলন করুন", "Record member withdrawal")}
            </p>
            <button class="savings-btn"
              data-action="withdraw">
              ${tr("উত্তোলন করুন", "Withdraw")}
            </button>
          </div>

          <div class="savings-card">
            <h3>${tr("লেনদেনের ইতিহাস", "Transaction History")}</h3>
            <p class="savings-muted">
              ${tr("সকল জমা ও উত্তোলন দেখুন", "View all transactions")}
            </p>
            <button class="savings-btn secondary"
              data-action="history">
              ${tr("ইতিহাস দেখুন", "View History")}
            </button>
          </div>

          <div class="savings-card">
            <h3>${tr("সদস্যভিত্তিক হিসাব", "Member Statement")}</h3>
            <p class="savings-muted">
              ${tr("প্রতিটি সদস্যের হিসাব দেখুন", "View each member's statement")}
            </p>
            <button class="savings-btn secondary"
              data-action="statement">
              ${tr("হিসাব দেখুন", "View Statement")}
            </button>
          </div>

          <div class="savings-card">
            <h3>${tr("Excel হিসাব", "Excel Accounts")}</h3>
            <p class="savings-muted">
              ${tr("প্রতিটি সদস্যের আলাদা সারিতে পূর্ণ হিসাব", "Full accounts with one row per member")}
            </p>
            <button class="savings-btn success"
              data-action="excel">
              ${tr("Excel Sheet খুলুন", "Open Excel Sheet")}
            </button>
          </div>

        </div>
      </div>
    `;

    bindCommonActions();
  }

  // =======================================================
  // DEPOSIT / WITHDRAW FORM
  // =======================================================

  function renderTransactionForm(type) {
    const isDeposit = type === "deposit";

    pageContainer.innerHTML = `
      <div class="savings-wrap">

        ${pageHeading(
          isDeposit
            ? tr("সঞ্চয় জমা", "Savings Deposit")
            : tr("সঞ্চয় উত্তোলন", "Savings Withdrawal")
        )}

        <div class="savings-panel">

          <form id="savings-transaction-form">

            <div class="savings-form-grid">

              <div class="savings-field">
                <label>${tr("সদস্য", "Member")} *</label>
                <select name="memberId" id="savings-member" required>
                  ${memberOptions()}
                </select>
              </div>

              <div class="savings-field">
                <label>${tr("টাকার পরিমাণ", "Amount")} *</label>
                <input type="number" name="amount"
                  min="0.01" step="0.01" required>
              </div>

              <div class="savings-field">
                <label>${tr("তারিখ", "Date")} *</label>
                <input type="date" name="date"
                  value="${todayLocal()}" required>
              </div>

              <div class="savings-field">
                <label>${tr("মন্তব্য", "Note")}</label>
                <input type="text" name="note">
              </div>

            </div>

            <div id="savings-member-balance"
              class="savings-muted">
              ${tr("সদস্য নির্বাচন করুন।", "Select a member.")}
            </div>

            <div class="savings-actions">
              <button type="submit"
                class="savings-btn ${isDeposit ? "success" : ""}">
                ${tr("সংরক্ষণ করুন", "Save Transaction")}
              </button>
            </div>

          </form>
        </div>
      </div>
    `;

    bindCommonActions();

    const form = pageContainer.querySelector(
      "#savings-transaction-form"
    );

    const memberSelect = pageContainer.querySelector(
      "#savings-member"
    );

    memberSelect.addEventListener("change", () => {
      const balance = getBalance(memberSelect.value);

      pageContainer.querySelector(
        "#savings-member-balance"
      ).textContent = tr(
        "সদস্যের নিজস্ব ব্যালেন্স: " + money(balance),
        "Member's own balance: " + money(balance)
      );
    });

    form.addEventListener("submit", event => {
      event.preventDefault();

      const data = new FormData(form);

      const member = findMember(data.get("memberId"));
      const amount = Number(data.get("amount"));
      const date = data.get("date");

      if (!member) {
        notify(tr("সদস্য নির্বাচন করুন।", "Select a member."));
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        notify(tr("সঠিক পরিমাণ লিখুন।", "Enter a valid amount."));
        return;
      }

      if (!date) {
        notify(tr("তারিখ নির্বাচন করুন।", "Select a date."));
        return;
      }

      if (!isDeposit && amount > getBalance(member.id)) {
        notify(tr(
          "সদস্যের পর্যাপ্ত সঞ্চয় নেই।",
          "Insufficient member savings balance."
        ));
        return;
      }

      // Society cash must also have enough current balance
      // before a member withdrawal can be recorded.
      if (!isDeposit && amount > getCurrentSavingsBalance()) {
        notify(tr(
          "সমিতির বর্তমান ব্যালেন্সে পর্যাপ্ত টাকা নেই।",
          "Insufficient current society balance."
        ));
        return;
      }

      transactions.push({
        id: makeId(),
        transactionId: generateTransactionId(),
        memberId: member.id,
        memberNo: memberNumber(member),
        memberName: memberName(member),
        passbookNumber: memberPassbook(member),
        type,
        amount,
        date,
        note: String(data.get("note") || "").trim(),
        createdAt: new Date().toISOString()
      });

      saveTransactions();

      // Update Investment after deposit or withdrawal.
      syncFundBalance();

      notify(tr(
        "লেনদেন সফলভাবে সংরক্ষণ হয়েছে।",
        "Transaction saved successfully."
      ));

      activeScreen = "home";
      renderScreen();
    });
  }

  // =======================================================
  // TRANSACTION HISTORY
  // =======================================================

  function renderHistoryPage() {
    pageContainer.innerHTML = `
      <div class="savings-wrap">

        ${pageHeading(tr(
          "লেনদেনের ইতিহাস",
          "Transaction History"
        ))}

        ${summaryCards()}

        <div class="savings-panel">

          <div class="savings-field">
            <label>${tr(
              "সদস্য, মোবাইল, পাসবুক বা লেনদেন নম্বর দিয়ে খুঁজুন",
              "Search member, phone, passbook or transaction ID"
            )}</label>

            <input type="search" id="savings-search"
              placeholder="${tr("খুঁজুন...", "Search...")}">
          </div>

          <div class="savings-table-wrap">
            <table class="savings-table">

              <thead>
                <tr>
                  <th>${tr("তারিখ", "Date")}</th>
                  <th>${tr("লেনদেন নম্বর", "Transaction ID")}</th>
                  <th>${tr("সদস্য", "Member")}</th>
                  <th>${tr("ধরন", "Type")}</th>
                  <th>${tr("জমা", "Deposit")}</th>
                  <th>${tr("উত্তোলন", "Withdraw")}</th>
                  <th>${tr("ব্যালেন্স", "Balance")}</th>
                  <th>${tr("মন্তব্য", "Note")}</th>
                  <th>${tr("মুছুন", "Delete")}</th>
                </tr>
              </thead>

              <tbody id="savings-table-body"></tbody>

            </table>
          </div>
        </div>
      </div>
    `;

    bindCommonActions();

    renderTransactionTable();

    pageContainer.querySelector("#savings-search")
      .addEventListener("input", renderTransactionTable);

    pageContainer.querySelector("#savings-table-body")
      .addEventListener("click", event => {

        const button = event.target.closest(
          "[data-delete-transaction]"
        );

        if (!button) return;

        const transactionId = button.dataset.deleteTransaction;

        if (!confirm(tr(
          "এই লেনদেন স্থায়ীভাবে মুছে ফেলবেন?",
          "Permanently delete this transaction?"
        ))) return;

        transactions = transactions.filter(item =>
          String(item.transactionId) !== String(transactionId)
        );

        saveTransactions();

        // Deleting a deposit/withdraw changes the raw savings balance.
        syncFundBalance();

        renderTransactionTable();

        // Update summary cards after deletion.
        renderScreen();
      });
  }

  function renderTransactionTable() {
    const tbody = pageContainer?.querySelector(
      "#savings-table-body"
    );

    if (!tbody) return;

    const search = (
      pageContainer.querySelector("#savings-search")?.value || ""
    ).toLowerCase().trim();

    const sorted = [...transactions].sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || "")) ||
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );

    const filtered = sorted.filter(item => {
      const member = findMember(item.memberId);

      const searchable = [
        item.memberName,
        item.memberNo,
        item.passbookNumber,
        item.transactionId,
        item.note,
        memberPhone(member),
        memberName(member),
        memberNumber(member),
        memberPassbook(member)
      ].join(" ").toLowerCase();

      return searchable.includes(search);
    });

    if (!filtered.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="savings-empty">
            ${tr("কোনো লেনদেন পাওয়া যায়নি।", "No transactions found.")}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(item => `
      <tr>
        <td>${escapeHTML(item.date)}</td>

        <td>${escapeHTML(item.transactionId)}</td>

        <td>${escapeHTML(item.memberName)}</td>

        <td>
          ${item.type === "deposit"
            ? tr("জমা", "Deposit")
            : tr("উত্তোলন", "Withdraw")}
        </td>

        <td>
          ${item.type === "deposit" ? money(item.amount) : "-"}
        </td>

        <td>
          ${item.type === "withdraw" ? money(item.amount) : "-"}
        </td>

        <td>${money(getBalance(item.memberId))}</td>

        <td>${escapeHTML(item.note || "")}</td>

        <td>
          <button class="savings-btn danger"
            data-delete-transaction="${escapeHTML(item.transactionId)}">
            ${tr("মুছুন", "Delete")}
          </button>
        </td>
      </tr>
    `).join("");
  }

  // =======================================================
  // MEMBER STATEMENT
  // =======================================================

  function renderStatementPage() {
    pageContainer.innerHTML = `
      <div class="savings-wrap">

        ${pageHeading(tr(
          "সদস্যভিত্তিক হিসাব",
          "Member Statement"
        ))}

        <div class="savings-panel">

          <div class="savings-field">
            <label>${tr("সদস্য নির্বাচন করুন", "Select Member")}</label>
            <select id="statement-member">
              ${memberOptions()}
            </select>
          </div>

          <div id="statement-result">
            <div class="savings-empty">
              ${tr("সদস্য নির্বাচন করুন।", "Select a member.")}
            </div>
          </div>

        </div>
      </div>
    `;

    bindCommonActions();

    pageContainer.querySelector("#statement-member")
      .addEventListener("change", event => {
        renderMemberStatement(event.target.value);
      });
  }

  function renderMemberStatement(memberId) {
    const target = pageContainer.querySelector(
      "#statement-result"
    );

    const member = findMember(memberId);

    if (!member) {
      target.innerHTML = `
        <div class="savings-empty">
          ${tr("সদস্য পাওয়া যায়নি।", "Member not found.")}
        </div>
      `;
      return;
    }

    const list = getMemberTransactions(memberId).sort(
      (a, b) =>
        String(a.date || "").localeCompare(String(b.date || "")) ||
        String(a.createdAt || "").localeCompare(String(b.createdAt || ""))
    );

    let balance = 0;

    const rows = list.map(item => {
      const amount = Number(item.amount) || 0;

      balance += item.type === "deposit"
        ? amount
        : -amount;

      return `
        <tr>
          <td>${escapeHTML(item.date)}</td>
          <td>${escapeHTML(item.transactionId)}</td>
          <td>${item.type === "deposit"
            ? tr("জমা", "Deposit")
            : tr("উত্তোলন", "Withdraw")}</td>
          <td>${item.type === "deposit" ? money(amount) : "-"}</td>
          <td>${item.type === "withdraw" ? money(amount) : "-"}</td>
          <td>${money(balance)}</td>
        </tr>
      `;
    }).join("");

    target.innerHTML = `
      <div class="savings-grid">

        <div class="savings-card">
          <small>${tr("সদস্যের নাম", "Member Name")}</small>
          <strong>${escapeHTML(memberName(member))}</strong>
        </div>

        <div class="savings-card">
          <small>${tr("সদস্য নম্বর", "Member Number")}</small>
          <strong>${escapeHTML(memberNumber(member))}</strong>
        </div>

        <div class="savings-card">
          <small>${tr("বর্তমান ব্যালেন্স", "Current Balance")}</small>
          <strong>${money(getBalance(memberId))}</strong>
        </div>

      </div>

      <div class="savings-table-wrap">
        <table class="savings-table">
          <thead>
            <tr>
              <th>${tr("তারিখ", "Date")}</th>
              <th>${tr("লেনদেন নম্বর", "Transaction ID")}</th>
              <th>${tr("ধরন", "Type")}</th>
              <th>${tr("জমা", "Deposit")}</th>
              <th>${tr("উত্তোলন", "Withdraw")}</th>
              <th>${tr("ব্যালেন্স", "Balance")}</th>
            </tr>
          </thead>

          <tbody>
            ${rows || `
              <tr>
                <td colspan="6" class="savings-empty">
                  ${tr("কোনো লেনদেন নেই।", "No transactions.")}
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    `;
  }

  // =======================================================
  // MEMBER-WISE EXCEL PAGE
  // =======================================================

  function renderExcelPage() {
    pageContainer.innerHTML = `
      <div class="savings-wrap">

        ${pageHeading(tr(
          "সদস্যভিত্তিক Excel হিসাব",
          "Member-wise Excel Accounts"
        ))}

        ${summaryCards()}

        <div class="savings-panel">

          <h3>${tr(
            "সকল সদস্যের হিসাব",
            "All Members Accounts"
          )}</h3>

          <p class="savings-muted">
            ${tr(
              "প্রতিটি সদস্যের জন্য একটি সারি থাকবে। এখান থেকে সরাসরি জমা ও উত্তোলন করতে পারবেন।",
              "Each member has one row. You can record deposits and withdrawals directly here."
            )}
          </p>

          <div class="savings-excel-note">
            ${tr(
              "নতুন সদস্য যোগ করলে তালিকা রিফ্রেশ করুন অথবা পেজটি আবার খুলুন। সদস্যের হিসাব স্বয়ংক্রিয়ভাবে দেখা যাবে।",
              "Refresh the list or reopen this page after adding a member. Their account will appear automatically."
            )}
          </div>

          <div class="savings-actions">

            <button class="savings-btn secondary"
              id="excel-refresh">
              ${tr("তালিকা রিফ্রেশ", "Refresh List")}
            </button>

            <button class="savings-btn success"
              id="excel-export">
              ${tr("Excel ডাউনলোড", "Download Excel")}
            </button>

            <button class="savings-btn secondary"
              id="excel-import-button">
              ${tr("Excel ফাইল থেকে লেনদেন আনুন", "Import Transactions")}
            </button>

            <input type="file" id="excel-import-file"
              accept=".xlsx,.xls,.csv" hidden>

          </div>

          <div class="savings-field">
            <label>${tr("সদস্য খুঁজুন", "Search Member")}</label>

            <input type="search" id="excel-member-search"
              placeholder="${tr(
                "নাম, সদস্য নম্বর, পাসবুক বা মোবাইল লিখুন",
                "Search name, member number, passbook or phone"
              )}">
          </div>

        </div>

        <div class="savings-panel">

          <div class="savings-table-wrap">

            <table class="savings-table savings-excel-table">

              <thead>
                <tr>
                  <th>${tr("ক্রম", "No.")}</th>
                  <th>${tr("সদস্যের নাম", "Member Name")}</th>
                  <th>${tr("সদস্য নম্বর", "Member No.")}</th>
                  <th>${tr("পাসবুক নম্বর", "Passbook No.")}</th>
                  <th>${tr("মোবাইল", "Mobile")}</th>
                  <th>${tr("মোট জমা", "Total Deposit")}</th>
                  <th>${tr("মোট উত্তোলন", "Total Withdraw")}</th>
                  <th>${tr("বর্তমান ব্যালেন্স", "Current Balance")}</th>
                  <th>${tr("নতুন জমা", "New Deposit")}</th>
                  <th>${tr("নতুন উত্তোলন", "New Withdraw")}</th>
                  <th>${tr("তারিখ", "Date")}</th>
                  <th>${tr("মন্তব্য", "Note")}</th>
                  <th>${tr("সংরক্ষণ", "Save")}</th>
                </tr>
              </thead>

              <tbody id="excel-member-body"></tbody>

            </table>

          </div>

        </div>

      </div>
    `;

    bindCommonActions();
    renderExcelMemberRows();
    bindMemberExcelActions();
  }

  // =======================================================
  // RENDER ALL MEMBERS IN EXCEL
  // =======================================================

  function renderExcelMemberRows() {
    const tbody = pageContainer?.querySelector(
      "#excel-member-body"
    );

    if (!tbody) return;

    const search = (
      pageContainer.querySelector("#excel-member-search")?.value || ""
    ).toLowerCase().trim();

    const members = getMembers();

    const filtered = members.filter(member => {
      const text = [
        memberName(member),
        memberNumber(member),
        memberPassbook(member),
        memberPhone(member)
      ].join(" ").toLowerCase();

      return text.includes(search);
    });

    if (!filtered.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="13" class="savings-empty">
            ${tr("কোনো সদস্য পাওয়া যায়নি।", "No members found.")}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map((member, index) => {
      const id = String(member.id);

      const deposit = getTotalByType("deposit", id);
      const withdraw = getTotalByType("withdraw", id);
      const balance = getBalance(id);

      return `
        <tr data-excel-member="${escapeHTML(id)}">

          <td>${index + 1}</td>

          <td><strong>${escapeHTML(memberName(member))}</strong></td>

          <td>${escapeHTML(memberNumber(member))}</td>

          <td>${escapeHTML(memberPassbook(member))}</td>

          <td>${escapeHTML(memberPhone(member))}</td>

          <td>${money(deposit)}</td>

          <td>${money(withdraw)}</td>

          <td><strong>${money(balance)}</strong></td>

          <td>
            <input type="number"
              data-excel-field="deposit"
              min="0" step="0.01"
              placeholder="0.00">
          </td>

          <td>
            <input type="number"
              data-excel-field="withdraw"
              min="0" step="0.01"
              placeholder="0.00">
          </td>

          <td>
            <input type="date"
              data-excel-field="date"
              value="${todayLocal()}">
          </td>

          <td>
            <input type="text"
              data-excel-field="note"
              placeholder="${tr("মন্তব্য", "Note")}">
          </td>

          <td>
            <button type="button"
              class="savings-btn success"
              data-excel-save="${escapeHTML(id)}">
              ${tr("সংরক্ষণ", "Save")}
            </button>
          </td>

        </tr>
      `;
    }).join("");
  }

  // =======================================================
  // EXCEL EVENTS
  // =======================================================

  function bindMemberExcelActions() {
    const search = pageContainer.querySelector(
      "#excel-member-search"
    );

    const tbody = pageContainer.querySelector(
      "#excel-member-body"
    );

    const refresh = pageContainer.querySelector(
      "#excel-refresh"
    );

    const exportButton = pageContainer.querySelector(
      "#excel-export"
    );

    const importButton = pageContainer.querySelector(
      "#excel-import-button"
    );

    const importFile = pageContainer.querySelector(
      "#excel-import-file"
    );

    search.addEventListener("input", renderExcelMemberRows);

    refresh.addEventListener("click", () => {
      renderExcelMemberRows();

      notify(tr(
        "সদস্য তালিকা আপডেট হয়েছে।",
        "Member list refreshed."
      ));
    });

    exportButton.addEventListener("click", exportMemberExcel);

    importButton.addEventListener("click", () => {
      importFile.click();
    });

    importFile.addEventListener("change", async event => {
      const file = event.target.files?.[0];

      if (!file) return;

      try {
        await importTransactionsFromExcel(file);
      } catch (error) {
        console.error("Excel import error:", error);

        notify(tr(
          "Excel ফাইল পড়া যায়নি।",
          "Could not read Excel file."
        ));
      }

      importFile.value = "";
    });

    tbody.addEventListener("click", event => {
      const button = event.target.closest(
        "[data-excel-save]"
      );

      if (!button) return;

      saveMemberExcelTransaction(
        button.dataset.excelSave
      );
    });
  }

  // =======================================================
  // SAVE MEMBER TRANSACTION FROM EXCEL ROW
  // =======================================================

  function saveMemberExcelTransaction(memberId) {
    const row = Array.from(
      pageContainer.querySelectorAll("[data-excel-member]")
    ).find(item =>
      item.dataset.excelMember === String(memberId)
    );

    if (!row) return;

    const member = findMember(memberId);

    if (!member) {
      notify(tr("সদস্য পাওয়া যায়নি।", "Member not found."));
      return;
    }

    const deposit = Number(
      row.querySelector('[data-excel-field="deposit"]').value
    ) || 0;

    const withdraw = Number(
      row.querySelector('[data-excel-field="withdraw"]').value
    ) || 0;

    const date = row.querySelector(
      '[data-excel-field="date"]'
    ).value;

    const note = row.querySelector(
      '[data-excel-field="note"]'
    ).value.trim();

    if (deposit <= 0 && withdraw <= 0) {
      notify(tr(
        "জমা অথবা উত্তোলনের পরিমাণ লিখুন।",
        "Enter a deposit or withdrawal amount."
      ));
      return;
    }

    if (deposit < 0 || withdraw < 0) {
      notify(tr(
        "ঋণাত্মক পরিমাণ দেওয়া যাবে না।",
        "Negative amounts are not allowed."
      ));
      return;
    }

    if (!date) {
      notify(tr("তারিখ নির্বাচন করুন।", "Select a date."));
      return;
    }

    const availableMemberBalance = getBalance(memberId) + deposit;

    if (withdraw > availableMemberBalance) {
      notify(tr(
        "সদস্যের পর্যাপ্ত ব্যালেন্স নেই।",
        "Insufficient member balance."
      ));
      return;
    }

    // Society cash balance must also cover the withdrawal.
    const availableSocietyBalance =
      getCurrentSavingsBalance() + deposit;

    if (withdraw > availableSocietyBalance) {
      notify(tr(
        "সমিতির বর্তমান ব্যালেন্সে পর্যাপ্ত টাকা নেই।",
        "Insufficient current society balance."
      ));
      return;
    }

    if (!confirm(tr(
      "এই সদস্যের লেনদেন সংরক্ষণ করবেন?",
      "Save this member's transactions?"
    ))) return;

    const newTransactions = [];

    if (deposit > 0) {
      newTransactions.push({
        id: makeId(),
        transactionId: generateTransactionId(),
        memberId: member.id,
        memberNo: memberNumber(member),
        memberName: memberName(member),
        passbookNumber: memberPassbook(member),
        type: "deposit",
        amount: deposit,
        date,
        note,
        createdAt: new Date().toISOString()
      });
    }

    if (withdraw > 0) {
      newTransactions.push({
        id: makeId(),
        transactionId: generateTransactionId(),
        memberId: member.id,
        memberNo: memberNumber(member),
        memberName: memberName(member),
        passbookNumber: memberPassbook(member),
        type: "withdraw",
        amount: withdraw,
        date,
        note,
        createdAt: new Date().toISOString()
      });
    }

    transactions.push(...newTransactions);

    saveTransactions();

    // Keep Investment balance synchronized.
    syncFundBalance();

    notify(tr(
      "সদস্যের হিসাব সফলভাবে সংরক্ষণ হয়েছে।",
      "Member transactions saved successfully."
    ));

    renderExcelPage();
  }

  // =======================================================
  // EXPORT EXCEL
  // =======================================================

  function exportMemberExcel() {
    const members = getMembers();

    const memberRows = members.map((member, index) => ({
      "ক্রম": index + 1,
      "সদস্যের নাম": memberName(member),
      "সদস্য নম্বর": memberNumber(member),
      "পাসবুক নম্বর": memberPassbook(member),
      "মোবাইল": memberPhone(member),
      "মোট জমা": getTotalByType("deposit", member.id),
      "মোট উত্তোলন": getTotalByType("withdraw", member.id),
      "বর্তমান ব্যালেন্স": getBalance(member.id)
    }));

    const transactionRows = transactions.map(item => ({
      "লেনদেন নম্বর": item.transactionId,
      "সদস্যের নাম": item.memberName,
      "সদস্য নম্বর": item.memberNo,
      "পাসবুক নম্বর": item.passbookNumber,
      "তারিখ": item.date,
      "ধরন": item.type === "deposit" ? "জমা" : "উত্তোলন",
      "জমা": item.type === "deposit" ? Number(item.amount) : "",
      "উত্তোলন": item.type === "withdraw" ? Number(item.amount) : "",
      "পরিমাণ": Number(item.amount),
      "মন্তব্য": item.note || ""
    }));

    if (!window.XLSX) {
      notify(tr(
        "Excel লাইব্রেরি পাওয়া যায়নি।",
        "Excel library not found."
      ));
      return;
    }

    const workbook = XLSX.utils.book_new();

    const memberSheet = XLSX.utils.json_to_sheet(memberRows);
    const transactionSheet = XLSX.utils.json_to_sheet(transactionRows);

    XLSX.utils.book_append_sheet(
      workbook,
      memberSheet,
      "সদস্যভিত্তিক হিসাব"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      transactionSheet,
      "লেনদেনের ইতিহাস"
    );

    XLSX.writeFile(
      workbook,
      "Batsorik-Member-Savings.xlsx"
    );
  }

  // =======================================================
  // IMPORT EXCEL TRANSACTIONS
  // =======================================================

  async function importTransactionsFromExcel(file) {
    if (!window.XLSX) {
      notify(tr(
        "Excel লাইব্রেরি পাওয়া যায়নি।",
        "Excel library not found."
      ));
      return;
    }

    const buffer = await file.arrayBuffer();

    const workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: true
    });

    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      notify(tr("Excel শিট পাওয়া যায়নি।", "No Excel sheet found."));
      return;
    }

    const rows = XLSX.utils.sheet_to_json(
      workbook.Sheets[sheetName],
      { defval: "" }
    );

    if (!rows.length) {
      notify(tr("Excel ফাইলে কোনো তথ্য নেই।", "No data found in Excel file."));
      return;
    }

    function getColumn(row, names) {
      const keys = Object.keys(row);

      for (const name of names) {
        const key = keys.find(item =>
          String(item).trim().toLowerCase() ===
          String(name).trim().toLowerCase()
        );

        if (key !== undefined) return row[key];
      }

      return "";
    }

    const members = getMembers();
    const imported = [];
    const errors = [];

    rows.forEach((row, index) => {
      const memberValue = String(getColumn(row, [
        "Member Number",
        "Member No.",
        "memberNo",
        "সদস্য নম্বর",
        "সদস্যের নাম",
        "Member Name",
        "সদস্য",
        "Passbook Number",
        "পাসবুক নম্বর"
      ])).trim();

      const member = members.find(item => [
        memberName(item),
        memberNumber(item),
        memberPassbook(item),
        memberPhone(item),
        String(item.id)
      ].some(value =>
        String(value || "").trim().toLowerCase() ===
        memberValue.toLowerCase()
      ));

      if (!member) {
        errors.push(
          `${index + 2}: ${tr("সদস্য পাওয়া যায়নি", "Member not found")}`
        );
        return;
      }

      const rawType = String(getColumn(row, [
        "Type",
        "ধরন",
        "লেনদেনের ধরন"
      ])).trim().toLowerCase();

      let type = rawType.includes("withdraw") ||
        rawType.includes("উত্তোলন")
        ? "withdraw"
        : "deposit";

      let amount = Number(getColumn(row, [
        "Amount",
        "পরিমাণ",
        "টাকা"
      ]));

      const depositAmount = getColumn(row, [
        "Deposit",
        "জমা"
      ]);

      const withdrawAmount = getColumn(row, [
        "Withdraw",
        "Withdrawal",
        "উত্তোলন"
      ]);

      if (depositAmount !== "") {
        amount = Number(depositAmount);
        type = "deposit";
      }

      if (withdrawAmount !== "") {
        amount = Number(withdrawAmount);
        type = "withdraw";
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        errors.push(
          `${index + 2}: ${tr("পরিমাণ সঠিক নয়", "Invalid amount")}`
        );
        return;
      }

      let rawDate = getColumn(row, [
        "Date",
        "তারিখ"
      ]);

      let date = todayLocal();

      if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
        date = [
          rawDate.getFullYear(),
          String(rawDate.getMonth() + 1).padStart(2, "0"),
          String(rawDate.getDate()).padStart(2, "0")
        ].join("-");
      } else if (typeof rawDate === "number" && rawDate > 20000) {
        const parsed = XLSX.SSF.parse_date_code(rawDate);

        if (parsed) {
          date = [
            parsed.y,
            String(parsed.m).padStart(2, "0"),
            String(parsed.d).padStart(2, "0")
          ].join("-");
        }
      } else if (String(rawDate).trim()) {
        const textDate = String(rawDate).trim();

        if (/^\d{4}-\d{2}-\d{2}$/.test(textDate)) {
          date = textDate;
        }
      }

      const transactionId = String(getColumn(row, [
        "Transaction ID",
        "লেনদেন নম্বর"
      ]) || "").trim();

      imported.push({
        id: makeId(),
        transactionId: transactionId || generateTransactionId(),
        memberId: member.id,
        memberNo: memberNumber(member),
        memberName: memberName(member),
        passbookNumber: memberPassbook(member),
        type,
        amount,
        date,
        note: String(getColumn(row, [
          "Note",
          "মন্তব্য"
        ]) || ""),
        createdAt: new Date().toISOString()
      });
    });

    if (errors.length) {
      notify(
        tr(
          "কিছু সারিতে সমস্যা পাওয়া গেছে:\n",
          "Some rows have errors:\n"
        ) + errors.slice(0, 12).join("\n")
      );

      return;
    }

    if (!imported.length) {
      notify(tr("আমদানি করার মতো হিসাব নেই।", "No transactions to import."));
      return;
    }

    const existingIds = new Set(
      transactions.map(item => String(item.transactionId))
    );

    const uniqueImported = imported.filter(item =>
      !existingIds.has(String(item.transactionId))
    );

    if (!uniqueImported.length) {
      notify(tr(
        "এই লেনদেনগুলো আগে থেকেই ERP-তে আছে।",
        "These transactions already exist in ERP."
      ));
      return;
    }

    if (!confirm(tr(
      uniqueImported.length + "টি লেনদেন ERP-তে আমদানি করবেন?",
      "Import " + uniqueImported.length + " transactions into ERP?"
    ))) return;

    // Validate member balances and society cash balance.
    const memberBalances = new Map();

    let societyBalance = getCurrentSavingsBalance();

    for (const item of uniqueImported) {
      const key = String(item.memberId);

      const memberBalance = memberBalances.has(key)
        ? memberBalances.get(key)
        : getBalance(item.memberId);

      if (item.type === "withdraw") {
        if (item.amount > memberBalance) {
          notify(tr(
            "আমদানি বাতিল। " + item.memberName +
            " সদস্যের পর্যাপ্ত ব্যালেন্স নেই।",
            "Import cancelled. Insufficient member balance for " +
            item.memberName + "."
          ));
          return;
        }

        if (item.amount > societyBalance) {
          notify(tr(
            "আমদানি বাতিল। সমিতির বর্তমান ব্যালেন্সে পর্যাপ্ত টাকা নেই।",
            "Import cancelled. Insufficient current society balance."
          ));
          return;
        }

        memberBalances.set(key, memberBalance - item.amount);
        societyBalance -= item.amount;

      } else {
        memberBalances.set(key, memberBalance + item.amount);
        societyBalance += item.amount;
      }
    }

    transactions.push(...uniqueImported);

    saveTransactions();

    // Update Investment after Excel import.
    syncFundBalance();

    notify(tr(
      "Excel থেকে লেনদেন সফলভাবে আমদানি হয়েছে।",
      "Excel transactions imported successfully."
    ));

    renderExcelPage();
  }

  // =======================================================
  // COMMON BUTTON ACTIONS
  // =======================================================

  function bindCommonActions() {
    if (!pageContainer) return;

    pageContainer.querySelectorAll("[data-action]")
      .forEach(button => {

        button.addEventListener("click", () => {
          const action = button.dataset.action;

          if (action === "home") {
            activeScreen = "home";
          } else if (action === "deposit") {
            activeScreen = "deposit";
          } else if (action === "withdraw") {
            activeScreen = "withdraw";
          } else if (action === "history") {
            activeScreen = "history";
          } else if (action === "statement") {
            activeScreen = "statement";
          } else if (action === "excel") {
            activeScreen = "excel";
          }

          renderScreen();
        });
      });
  }

  // =======================================================
  // PUBLIC FUNCTIONS
  // =======================================================

  // IMPORTANT:
  // Investment needs the RAW savings total.
  // Do not subtract transfers in this function.
  window.getSavingsTotalForFund = function() {
    return getTotalSavings();
  };

  // Savings Current Balance after cash transfers.
  window.getSavingsCurrentBalance = function() {
    return getCurrentSavingsBalance();
  };

  // Raw savings balance before fund transfers.
  window.getSavingsRawBalance = function() {
    return getTotalSavings();
  };

  // Net cash transfers.
  window.getSavingsNetCashTransfers = function() {
    return getNetCashTransfers();
  };

  // Used by app.js
  window.renderSavingsPage = renderSavingsPage;

  // Other modules can use these helpers.
  window.getSavingsTransactions = function() {
    return [...transactions];
  };

  window.getSavingsMemberBalance = function(memberId) {
    return getBalance(memberId);
  };

  window.getSavingsTotalDeposits = function() {
    return getTotalByType("deposit");
  };

  window.getSavingsTotalWithdrawals = function() {
    return getTotalByType("withdraw");
  };

  // Refresh Savings page if it is currently open.
  window.refreshSavingsPage = function() {
    transactions = loadTransactions();

    if (pageContainer) {
      renderScreen();
    }
  };

  // =======================================================
  // INVESTMENT TRANSFER CHANGE LISTENER
  // =======================================================

  // Investment module should dispatch this event whenever
  // a transfer is created, cancelled, edited or deleted.
  window.addEventListener(
    "batsorik-fund-balance-changed",
    function() {
      if (pageContainer && activeScreen === "home") {
        renderScreen();
      }
    }
  );

  // Also support the savings balance event.
  window.addEventListener(
    "batsorik-savings-balance-changed",
    function() {
      if (pageContainer && activeScreen === "home") {
        renderScreen();
      }
    }
  );

  // =======================================================
  // INITIALIZATION
  // =======================================================

  console.log(
    "Batsorik Savings Management loaded successfully."
  );

})();
