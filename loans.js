/* =========================================================
   BATSORIK COOPERATIVE SOCIETY ERP
   LOAN MANAGEMENT
   COMPLETE VERSION
   Bangla + English

   FEATURES:
   1. Registered Member Loan
   2. Cash / Bank Loan Disbursement
   3. Installment Repayment
   4. Full Repayment
   5. Select Receiving Cash / Bank Account
   6. Automatic Paid / Due Calculation
   7. Loan History
   8. Investment Balance Integration
========================================================= */

(() => {
  "use strict";

  // =======================================================
  // 1. STORAGE
  // =======================================================

  const LOAN_KEY = "batsorik-erp-loans";
  const MEMBER_KEY = "batsorik-erp-members";
  const DISBURSEMENT_KEY = "batsorik-erp-loan-disbursements";
  const REPAYMENT_KEY = "batsorik-erp-loan-repayments";

  let currentContainer = null;
  let selectedRepaymentLoanId = null;

  // =======================================================
  // 2. LANGUAGE
  // =======================================================

  function isEnglish() {
    return document.documentElement.lang === "en";
  }

  function tr(bn, en) {
    return isEnglish() ? en : bn;
  }

  // =======================================================
  // 3. STORAGE HELPERS
  // =======================================================

  function loadData(key) {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Storage read error:", key, error);
      return [];
    }
  }

  function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 8);
  }

  function money(value) {
    return Number(value || 0).toLocaleString(
      isEnglish() ? "en-US" : "bn-BD",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    );
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function today() {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000)
      .toISOString().slice(0, 10);
  }

  function validAmount(value) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0;
  }

  // =======================================================
  // 4. DATA
  // =======================================================

  function getLoans() {
    return loadData(LOAN_KEY);
  }

  function getMembers() {
    return loadData(MEMBER_KEY);
  }

  function getLoanDisbursements() {
    return loadData(DISBURSEMENT_KEY);
  }

  function getLoanRepayments() {
    return loadData(REPAYMENT_KEY);
  }

  function getActiveLoans() {
    return getLoans().filter(loan =>
      loan.status !== "cancelled"
    );
  }

  function getMemberName(member) {
    return member.name ||
      member.memberName ||
      member.fullName ||
      "";
  }

  function getMemberNumber(member) {
    return member.memberNo ||
      member.memberNumber ||
      member.passbookNo ||
      member.id ||
      "";
  }

  // =======================================================
  // 5. FUND ACCOUNT HELPERS
  // =======================================================

  function getFundAccounts() {
    if (typeof window.getFundAccounts !== "function") {
      return [];
    }

    const accounts = window.getFundAccounts();

    return Array.isArray(accounts) ? accounts : [];
  }

  function isCashOrBank(account) {
    const type = String(account.type || "").toLowerCase();

    return (
      type === "cash" ||
      type === "bank" ||
      type.includes("cash") ||
      type.includes("bank")
    );
  }

  function getActiveCashBankAccounts() {
    return getFundAccounts().filter(account => {
      return account.active !== false &&
        account.status !== "inactive" &&
        isCashOrBank(account);
    });
  }

  function getAccountBalance(accountId) {
    if (typeof window.getFundAccountBalance !== "function") {
      return null;
    }

    return Number(window.getFundAccountBalance(accountId));
  }

  function getAccountName(accountId) {
    const account = getFundAccounts().find(item =>
      String(item.id) === String(accountId)
    );

    return account ? account.name : "";
  }

  // =======================================================
  // 6. LOAN CALCULATION
  // =======================================================

  function calculateProfit(amount, profitType, profitValue) {
    amount = Number(amount || 0);
    profitValue = Number(profitValue || 0);

    if (profitType === "percentage") {
      return amount * profitValue / 100;
    }

    return profitValue;
  }

  function getLoanTotalPayable(loan) {
    const total = Number(
      loan.totalPayable ??
      (Number(loan.amount || 0) + Number(loan.profit || 0))
    );

    return Number.isFinite(total) ? total : 0;
  }

  function getLoanPaid(loan) {
    const paid = Number(loan.paid || 0);
    return Number.isFinite(paid) ? paid : 0;
  }

  function getLoanDue(loan) {
    return Math.max(
      0,
      getLoanTotalPayable(loan) - getLoanPaid(loan)
    );
  }

  function refreshLoanValues(loan) {
    loan.paid = getLoanPaid(loan);
    loan.due = getLoanDue(loan);

    if (loan.due <= 0.009) {
      loan.due = 0;
      loan.status = "paid";
    } else {
      loan.status = "active";
    }

    return loan;
  }

  // =======================================================
  // 7. SUMMARY
  // =======================================================

  function getLoanSummary() {
    const loans = getActiveLoans();

    let totalLoan = 0;
    let totalPaid = 0;
    let totalDue = 0;

    loans.forEach(loan => {
      totalLoan += getLoanTotalPayable(loan);
      totalPaid += getLoanPaid(loan);
      totalDue += getLoanDue(loan);
    });

    return {
      totalLoan,
      totalPaid,
      totalDue,
      totalCount: loans.length
    };
  }

  // =======================================================
  // 8. LOAN NUMBER
  // =======================================================

  function generateLoanNumber() {
    const loans = getLoans();
    const number = loans.length + 1;

    return "LN-" + today().replace(/-/g, "") +
      "-" + String(number).padStart(4, "0");
  }

  // =======================================================
  // 9. LOAN DISBURSEMENT
  // =======================================================

  function createLoanAndDisbursement(data) {
    if (typeof window.getFundAccountBalance !== "function") {
      alert(tr(
        "তহবিল ব্যবস্থাপনা চালু নেই।",
        "Fund management is not available."
      ));
      return false;
    }

    const accounts = getActiveCashBankAccounts();

    const account = accounts.find(item =>
      String(item.id) === String(data.accountId)
    );

    if (!account) {
      alert(tr(
        "সক্রিয় Cash অথবা Bank হিসাব নির্বাচন করুন।",
        "Please select an active Cash or Bank account."
      ));
      return false;
    }

    const balance = getAccountBalance(account.id);

    if (!Number.isFinite(balance)) {
      alert(tr(
        "হিসাবের বর্তমান ব্যালেন্স পাওয়া যাচ্ছে না।",
        "Unable to read the account balance."
      ));
      return false;
    }

    if (Number(data.amount) > balance) {
      alert(tr(
        "হিসাবে পর্যাপ্ত টাকা নেই।",
        "Insufficient account balance."
      ));
      return false;
    }

    const members = getMembers();

    const member = members.find(item =>
      String(item.id) === String(data.memberId)
    );

    if (!member) {
      alert(tr(
        "সদস্য পাওয়া যায়নি।",
        "Member not found."
      ));
      return false;
    }

    const loans = getLoans();
    const disbursements = getLoanDisbursements();

    const loanId = makeId("LOAN");
    const loanNumber = generateLoanNumber();

    const profit = calculateProfit(
      data.amount,
      data.profitType,
      data.profitValue
    );

    const totalPayable = Number(data.amount) + profit;

    const loan = {
      id: loanId,
      loanNumber,

      memberId: member.id,
      memberNo: getMemberNumber(member),
      memberName: getMemberName(member),
      memberPhone: member.phone || "",

      accountId: account.id,
      accountName: account.name,

      amount: Number(data.amount),
      profitType: data.profitType,
      profitValue: Number(data.profitValue),
      profit,

      totalPayable,
      paid: 0,
      due: totalPayable,

      date: data.date,
      note: data.note || "",

      status: "active",
      createdAt: new Date().toISOString()
    };

    const disbursement = {
      id: makeId("DISBURSE"),
      loanId,
      loanNumber,

      memberId: member.id,
      memberName: getMemberName(member),

      accountId: account.id,
      accountName: account.name,

      amount: Number(data.amount),
      date: data.date,
      note: data.note || "",

      status: "completed",
      createdAt: new Date().toISOString()
    };

    try {
      saveData(LOAN_KEY, [...loans, loan]);

      try {
        saveData(DISBURSEMENT_KEY, [
          ...disbursements,
          disbursement
        ]);
      } catch (error) {
        saveData(LOAN_KEY, loans);
        throw error;
      }

    } catch (error) {
      console.error(error);

      alert(tr(
        "ঋণের তথ্য সংরক্ষণ করা যায়নি।",
        "Unable to save loan information."
      ));

      return false;
    }

    if (typeof window.refreshInvestmentBalance === "function") {
      window.refreshInvestmentBalance();
    }

    return true;
  }

  // =======================================================
  // 10. REPAYMENT
  // =======================================================

  function saveLoanRepayment(data) {
    const loans = getLoans();
    const repayments = getLoanRepayments();

    const loanIndex = loans.findIndex(loan =>
      String(loan.id) === String(data.loanId)
    );

    if (loanIndex === -1) {
      alert(tr(
        "ঋণের তথ্য পাওয়া যায়নি।",
        "Loan record not found."
      ));
      return false;
    }

    const loan = loans[loanIndex];

    if (loan.status === "cancelled") {
      alert(tr(
        "বাতিল করা ঋণে টাকা আদায় করা যাবে না।",
        "Repayment is not allowed for a cancelled loan."
      ));
      return false;
    }

    const due = getLoanDue(loan);
    const amount = Number(data.amount);

    if (due <= 0.009) {
      alert(tr(
        "এই ঋণের সম্পূর্ণ টাকা আদায় হয়ে গেছে।",
        "This loan has already been fully repaid."
      ));
      return false;
    }

    if (!validAmount(amount)) {
      alert(tr(
        "সঠিক আদায়ের পরিমাণ লিখুন।",
        "Enter a valid repayment amount."
      ));
      return false;
    }

    if (amount > due + 0.009) {
      alert(tr(
        "আদায়ের পরিমাণ বকেয়া টাকার বেশি হতে পারবে না।",
        "Repayment cannot exceed the outstanding due."
      ));
      return false;
    }

    if (data.repaymentType === "full" &&
        Math.abs(amount - due) > 0.009) {
      alert(tr(
        "এককালীন সম্পূর্ণ টাকা আদায়ের পরিমাণ বকেয়া টাকার সমান হতে হবে।",
        "Full repayment amount must equal the outstanding due."
      ));
      return false;
    }

    const accounts = getActiveCashBankAccounts();

    const account = accounts.find(item =>
      String(item.id) === String(data.accountId)
    );

    if (!account) {
      alert(tr(
        "টাকা জমার জন্য সক্রিয় Cash অথবা Bank হিসাব নির্বাচন করুন।",
        "Select an active Cash or Bank receiving account."
      ));
      return false;
    }

    const updatedLoan = { ...loan };

    updatedLoan.paid = getLoanPaid(loan) + amount;
    updatedLoan.due = Math.max(
      0,
      getLoanTotalPayable(loan) - updatedLoan.paid
    );

    if (updatedLoan.due <= 0.009) {
      updatedLoan.due = 0;
      updatedLoan.status = "paid";
    } else {
      updatedLoan.status = "active";
    }

    const repayment = {
      id: makeId("REPAY"),

      loanId: loan.id,
      loanNumber: loan.loanNumber,

      memberId: loan.memberId,
      memberName: loan.memberName,

      accountId: account.id,
      accountName: account.name,

      amount,
      date: data.date,

      repaymentType: data.repaymentType,
      note: data.note || "",

      status: "completed",
      createdAt: new Date().toISOString()
    };

    const updatedLoans = [...loans];
    updatedLoans[loanIndex] = updatedLoan;

    try {
      saveData(REPAYMENT_KEY, [...repayments, repayment]);

      try {
        saveData(LOAN_KEY, updatedLoans);
      } catch (error) {
        saveData(REPAYMENT_KEY, repayments);
        throw error;
      }

    } catch (error) {
      console.error(error);

      alert(tr(
        "ঋণ আদায়ের তথ্য সংরক্ষণ করা যায়নি।",
        "Unable to save repayment information."
      ));

      return false;
    }

    if (typeof window.refreshInvestmentBalance === "function") {
      window.refreshInvestmentBalance();
    }

    return true;
  }

  // =======================================================
  // 11. MEMBER OPTIONS
  // =======================================================

  function getMemberOptions() {
    const members = getMembers();

    if (!members.length) {
      return `<option value="">${tr(
        "কোনো সদস্য পাওয়া যায়নি",
        "No members found"
      )}</option>`;
    }

    return members
      .filter(member =>
        member.status !== "inactive" &&
        member.status !== "deleted"
      )
      .map(member => `
        <option value="${escapeHTML(member.id)}">
          ${escapeHTML(getMemberNumber(member))}
          - ${escapeHTML(getMemberName(member))}
        </option>
      `)
      .join("");
  }

  // =======================================================
  // 12. FUND ACCOUNT OPTIONS
  // =======================================================

  function getFundOptions(selectedId = "") {
    const accounts = getActiveCashBankAccounts();

    if (!accounts.length) {
      return `<option value="">${tr(
        "সক্রিয় Cash/Bank হিসাব নেই",
        "No active Cash/Bank accounts"
      )}</option>`;
    }

    return accounts.map(account => `
      <option
        value="${escapeHTML(account.id)}"
        ${String(account.id) === String(selectedId) ? "selected" : ""}
      >
        ${escapeHTML(account.name)}
      </option>
    `).join("");
  }

  // =======================================================
  // 13. LOAN FORM
  // =======================================================

  function renderLoanForm() {
    const accounts = getActiveCashBankAccounts();

    return `
      <div class="loan-panel" id="loan-form-panel" style="display:none;">

        <h3>${tr("নতুন ঋণ প্রদান", "Create New Loan")}</h3>

        <form id="loan-form">

          <div class="loan-grid">

            <div>
              <label>${tr("সদস্য নির্বাচন", "Select Member")} *</label>
              <select id="loan-member" required>
                <option value="">${tr(
                  "সদস্য নির্বাচন করুন",
                  "Select a member"
                )}</option>
                ${getMemberOptions()}
              </select>
            </div>

            <div>
              <label>${tr("টাকা প্রদান হিসাব", "Disbursement Account")} *</label>
              <select id="loan-fund-account" required>
                <option value="">${tr(
                  "Cash/Bank নির্বাচন করুন",
                  "Select Cash/Bank"
                )}</option>
                ${getFundOptions()}
              </select>
              <small id="loan-fund-balance"></small>
            </div>

            <div>
              <label>${tr("ঋণের পরিমাণ", "Loan Amount")} *</label>
              <input
                type="number"
                id="loan-amount"
                min="0.01"
                step="0.01"
                required
              >
            </div>

            <div>
              <label>${tr("লাভের ধরন", "Profit Type")}</label>
              <select id="loan-profit-type">
                <option value="fixed">${tr(
                  "নির্দিষ্ট টাকা",
                  "Fixed Amount"
                )}</option>
                <option value="percentage">${tr(
                  "শতকরা হার",
                  "Percentage"
                )}</option>
              </select>
            </div>

            <div>
              <label id="loan-profit-value-label">
                ${tr("লাভের পরিমাণ", "Profit Amount")}
              </label>
              <input
                type="number"
                id="loan-profit-value"
                min="0"
                step="0.01"
                value="0"
              >
            </div>

            <div>
              <label>${tr("মোট লাভ", "Total Profit")}</label>
              <input id="loan-profit-result" readonly value="0.00">
            </div>

            <div>
              <label>${tr("সর্বমোট আদায়যোগ্য", "Total Payable")}</label>
              <input id="loan-total-payable" readonly value="0.00">
            </div>

            <div>
              <label>${tr("ঋণ প্রদানের তারিখ", "Loan Date")} *</label>
              <input
                type="date"
                id="loan-date"
                value="${today()}"
                required
              >
            </div>

          </div>

          <div>
            <label>${tr("বিবরণ", "Note")}</label>
            <textarea id="loan-note" rows="2"></textarea>
          </div>

          <div class="loan-actions">
            <button type="submit" class="btn-primary">
              ${tr("ঋণ প্রদান করুন", "Disburse Loan")}
            </button>

            <button type="button" id="loan-cancel-btn" class="btn-secondary">
              ${tr("বাতিল", "Cancel")}
            </button>
          </div>

        </form>
      </div>
    `;
  }

  // =======================================================
  // 14. REPAYMENT FORM
  // =======================================================

  function renderRepaymentForm() {
    return `
      <div class="loan-panel" id="loan-repayment-panel" style="display:none;">

        <h3>${tr("ঋণের টাকা আদায়", "Loan Repayment")}</h3>

        <div id="repayment-loan-info"></div>

        <form id="loan-repayment-form">

          <div class="loan-grid">

            <div>
              <label>${tr("আদায়ের ধরন", "Repayment Type")} *</label>
              <select id="repayment-type" required>
                <option value="installment">
                  ${tr("কিস্তিতে আদায়", "Installment")}
                </option>
                <option value="full">
                  ${tr("এককালীন সম্পূর্ণ আদায়", "Full Repayment")}
                </option>
              </select>
            </div>

            <div>
              <label>${tr("টাকা জমার হিসাব", "Receiving Account")} *</label>
              <select id="repayment-account" required>
                <option value="">${tr(
                  "Cash/Bank নির্বাচন করুন",
                  "Select Cash/Bank"
                )}</option>
                ${getFundOptions()}
              </select>
            </div>

            <div>
              <label>${tr("আদায়ের পরিমাণ", "Repayment Amount")} *</label>
              <input
                type="number"
                id="repayment-amount"
                min="0.01"
                step="0.01"
                required
              >
            </div>

            <div>
              <label>${tr("আদায়ের তারিখ", "Repayment Date")} *</label>
              <input
                type="date"
                id="repayment-date"
                value="${today()}"
                required
              >
            </div>

          </div>

          <div>
            <label>${tr("বিবরণ", "Note")}</label>
            <textarea id="repayment-note" rows="2"></textarea>
          </div>

          <div class="loan-actions">

            <button type="submit" class="btn-primary">
              ${tr("টাকা আদায় সংরক্ষণ", "Save Repayment")}
            </button>

            <button type="button" id="repayment-cancel-btn" class="btn-secondary">
              ${tr("বাতিল", "Cancel")}
            </button>

          </div>

        </form>
      </div>
    `;
  }

  // =======================================================
  // 15. LOAN TABLE
  // =======================================================

  function renderLoanTable() {
    const loans = getActiveLoans().sort((a, b) =>
      String(b.createdAt || "").localeCompare(
        String(a.createdAt || "")
      )
    );

    if (!loans.length) {
      return `
        <div class="loan-empty">
          ${tr("এখনো কোনো ঋণের তথ্য নেই।", "No loan records found.")}
        </div>
      `;
    }

    return `
      <div class="loan-table-wrapper">
        <table class="loan-table">

          <thead>
            <tr>
              <th>${tr("ঋণ নম্বর", "Loan No.")}</th>
              <th>${tr("সদস্য", "Member")}</th>
              <th>${tr("ঋণের পরিমাণ", "Loan Amount")}</th>
              <th>${tr("লাভ", "Profit")}</th>
              <th>${tr("মোট আদায়যোগ্য", "Total Payable")}</th>
              <th>${tr("আদায়", "Paid")}</th>
              <th>${tr("বকেয়া", "Due")}</th>
              <th>${tr("হিসাব", "Account")}</th>
              <th>${tr("তারিখ", "Date")}</th>
              <th>${tr("অবস্থা", "Status")}</th>
              <th>${tr("কার্যক্রম", "Action")}</th>
            </tr>
          </thead>

          <tbody id="loan-table-body">

            ${loans.map(loan => {
              refreshLoanValues(loan);

              const due = getLoanDue(loan);
              const paid = getLoanPaid(loan);

              return `
                <tr>
                  <td>${escapeHTML(loan.loanNumber || "")}</td>

                  <td>
                    <strong>${escapeHTML(loan.memberName || "")}</strong>
                    <small>${escapeHTML(loan.memberNo || "")}</small>
                  </td>

                  <td>${money(loan.amount)}</td>
                  <td>${money(loan.profit)}</td>
                  <td>${money(getLoanTotalPayable(loan))}</td>
                  <td>${money(paid)}</td>
                  <td>${money(due)}</td>

                  <td>${escapeHTML(loan.accountName || "")}</td>
                  <td>${escapeHTML(loan.date || "")}</td>

                  <td>
                    ${due <= 0.009
                      ? `<span class="loan-status paid">${tr("সম্পূর্ণ আদায়", "Paid")}</span>`
                      : `<span class="loan-status active">${tr("চলমান", "Active")}</span>`
                    }
                  </td>

                  <td>
                    ${due > 0.009
                      ? `<button
                          type="button"
                          class="loan-repay-btn"
                          data-loan-id="${escapeHTML(loan.id)}">
                          ${tr("টাকা আদায়", "Repay")}
                        </button>`
                      : `<span>${tr("সম্পন্ন", "Completed")}</span>`
                    }
                  </td>
                </tr>
              `;
            }).join("")}

          </tbody>
        </table>
      </div>
    `;
  }

  // =======================================================
  // 16. SUMMARY HTML
  // =======================================================

  function renderSummary() {
    const summary = getLoanSummary();

    return `
      <div class="loan-summary">

        <div class="loan-summary-card">
          <span>${tr("মোট ঋণ", "Total Payable")}</span>
          <strong>${money(summary.totalLoan)}</strong>
        </div>

        <div class="loan-summary-card">
          <span>${tr("মোট আদায়", "Total Paid")}</span>
          <strong>${money(summary.totalPaid)}</strong>
        </div>

        <div class="loan-summary-card">
          <span>${tr("মোট বকেয়া", "Total Due")}</span>
          <strong>${money(summary.totalDue)}</strong>
        </div>

        <div class="loan-summary-card">
          <span>${tr("ঋণের সংখ্যা", "Total Loans")}</span>
          <strong>${summary.totalCount}</strong>
        </div>

      </div>
    `;
  }

  // =======================================================
  // 17. MAIN PAGE
  // =======================================================

  function renderLoansPage(container) {
    if (container) {
      currentContainer = container;
    }

    if (!currentContainer) {
      currentContainer =
        document.getElementById("page-content") ||
        document.getElementById("main-content") ||
        document.querySelector("main");
    }

    if (!currentContainer) {
      console.error("Loan page container not found.");
      return;
    }

    currentContainer.innerHTML = `
      <div class="loan-management-page">

        <div class="loan-page-header">

          <div>
            <h2>${tr("ঋণ ব্যবস্থাপনা", "Loan Management")}</h2>
            <p>${tr(
              "সদস্যদের ঋণ প্রদান ও টাকা আদায়ের হিসাব",
              "Manage member loans and repayments"
            )}</p>
          </div>

          <div class="loan-header-actions">

            <button type="button" id="loan-back-btn" class="btn-secondary">
              ${tr("ড্যাশবোর্ডে ফিরে যান", "Back to Dashboard")}
            </button>

            <button type="button" id="loan-new-btn" class="btn-primary">
              + ${tr("নতুন ঋণ", "New Loan")}
            </button>

          </div>

        </div>

        ${renderSummary()}

        ${renderLoanForm()}

        ${renderRepaymentForm()}

        <div class="loan-list-section">

          <div class="loan-list-header">
            <h3>${tr("ঋণের তালিকা", "Loan List")}</h3>

            <input
              type="search"
              id="loan-search"
              placeholder="${tr(
                "সদস্য / ঋণ নম্বর / হিসাব খুঁজুন",
                "Search member / loan number / account"
              )}"
            >
          </div>

          <div id="loan-table-area">
            ${renderLoanTable()}
          </div>

        </div>

      </div>

      <style>
        .loan-management-page {
          width: 100%;
          color: var(--text-color, #1f2937);
        }

        .loan-page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .loan-page-header h2 {
          margin: 0 0 6px;
          font-size: 23px;
        }

        .loan-page-header p {
          margin: 0;
          color: #718096;
        }

        .loan-header-actions,
        .loan-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .loan-summary {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }

        .loan-summary-card {
          background: var(--card-bg, #fff);
          border: 1px solid var(--border-color, #e5e7eb);
          border-radius: 12px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .loan-summary-card span {
          color: #64748b;
          font-size: 13px;
        }

        .loan-summary-card strong {
          font-size: 22px;
          color: var(--primary-color, #2563eb);
        }

        .loan-panel {
          background: var(--card-bg, #fff);
          border: 1px solid var(--border-color, #e5e7eb);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 22px;
        }

        .loan-panel h3 {
          margin: 0 0 18px;
        }

        .loan-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 16px;
        }

        .loan-management-page label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 7px;
        }

        .loan-management-page input,
        .loan-management-page select,
        .loan-management-page textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 12px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: var(--input-bg, #fff);
          color: inherit;
          font: inherit;
        }

        .loan-management-page input:focus,
        .loan-management-page select:focus,
        .loan-management-page textarea:focus {
          outline: none;
          border-color: #2563eb;
        }

        .loan-management-page input[readonly] {
          background: #f1f5f9;
        }

        #loan-fund-balance {
          display: block;
          margin-top: 6px;
          color: #64748b;
        }

        .btn-primary,
        .btn-secondary,
        .loan-repay-btn {
          border: 0;
          border-radius: 8px;
          padding: 10px 16px;
          cursor: pointer;
          font: inherit;
          font-weight: 600;
        }

        .btn-primary {
          background: #2563eb;
          color: #fff;
        }

        .btn-secondary {
          background: #e2e8f0;
          color: #1e293b;
        }

        .loan-repay-btn {
          background: #2563eb;
          color: #fff;
          padding: 7px 11px;
          white-space: nowrap;
        }

        .loan-list-section {
          background: var(--card-bg, #fff);
          border: 1px solid var(--border-color, #e5e7eb);
          border-radius: 12px;
          padding: 18px;
        }

        .loan-list-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 16px;
        }

        .loan-list-header h3 {
          margin: 0;
        }

        .loan-list-header input {
          max-width: 320px;
        }

        .loan-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .loan-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1050px;
        }

        .loan-table th,
        .loan-table td {
          padding: 11px 10px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
          font-size: 13px;
          white-space: nowrap;
        }

        .loan-table th {
          background: #f1f5f9;
          color: #334155;
        }

        .loan-table td small {
          display: block;
          color: #64748b;
          margin-top: 4px;
        }

        .loan-status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .loan-status.active {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .loan-status.paid {
          background: #dcfce7;
          color: #166534;
        }

        .loan-empty {
          padding: 30px;
          text-align: center;
          color: #64748b;
        }

        #repayment-loan-info {
          background: #eff6ff;
          padding: 13px;
          border-radius: 8px;
          margin-bottom: 18px;
          line-height: 1.8;
        }

        @media (max-width: 800px) {
          .loan-summary {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .loan-grid {
            grid-template-columns: 1fr;
          }

          .loan-summary {
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }

          .loan-summary-card {
            padding: 12px;
          }

          .loan-summary-card strong {
            font-size: 17px;
          }

          .loan-header-actions {
            width: 100%;
          }
        }
      </style>
    `;

    attachEvents();
  }

  // =======================================================
  // 18. UPDATE LOAN CALCULATION DISPLAY
  // =======================================================

  function updateLoanCalculation() {
    const amountInput = document.getElementById("loan-amount");
    const typeInput = document.getElementById("loan-profit-type");
    const profitInput = document.getElementById("loan-profit-value");

    if (!amountInput || !typeInput || !profitInput) return;

    const amount = Number(amountInput.value || 0);
    const type = typeInput.value;
    const profitValue = Number(profitInput.value || 0);

    const profit = calculateProfit(amount, type, profitValue);
    const total = amount + profit;

    const profitResult = document.getElementById("loan-profit-result");
    const totalResult = document.getElementById("loan-total-payable");
    const label = document.getElementById("loan-profit-value-label");

    if (profitResult) {
      profitResult.value = profit.toFixed(2);
    }

    if (totalResult) {
      totalResult.value = total.toFixed(2);
    }

    if (label) {
      label.textContent = type === "percentage"
        ? tr("লাভের হার (%)", "Profit Rate (%)")
        : tr("লাভের পরিমাণ", "Profit Amount");
    }
  }

  // =======================================================
  // 19. UPDATE FUND BALANCE DISPLAY
  // =======================================================

  function updateFundBalanceDisplay() {
    const select = document.getElementById("loan-fund-account");
    const display = document.getElementById("loan-fund-balance");

    if (!select || !display) return;

    const accountId = select.value;

    if (!accountId) {
      display.textContent = "";
      return;
    }

    const balance = getAccountBalance(accountId);

    display.textContent = Number.isFinite(balance)
      ? tr("বর্তমান ব্যালেন্স: ", "Current Balance: ") + money(balance)
      : tr("ব্যালেন্স পাওয়া যাচ্ছে না", "Balance unavailable");
  }

  // =======================================================
  // 20. REPAYMENT FORM OPEN
  // =======================================================

  function openRepaymentForm(loanId) {
    const loan = getLoans().find(item =>
      String(item.id) === String(loanId)
    );

    if (!loan) return;

    const due = getLoanDue(loan);

    if (due <= 0.009) {
      alert(tr(
        "এই ঋণের টাকা সম্পূর্ণ আদায় হয়েছে।",
        "This loan has been fully repaid."
      ));
      return;
    }

    if (!getActiveCashBankAccounts().length) {
      alert(tr(
        "টাকা জমা দেওয়ার জন্য কোনো সক্রিয় Cash/Bank হিসাব নেই।",
        "No active Cash/Bank receiving account is available."
      ));
      return;
    }

    selectedRepaymentLoanId = loan.id;

    const panel = document.getElementById("loan-repayment-panel");
    const info = document.getElementById("repayment-loan-info");
    const amountInput = document.getElementById("repayment-amount");
    const typeInput = document.getElementById("repayment-type");

    if (!panel || !info || !amountInput || !typeInput) return;

    info.innerHTML = `
      <strong>${tr("ঋণ নম্বর:", "Loan No.:")}</strong>
      ${escapeHTML(loan.loanNumber || "")}
      <br>

      <strong>${tr("সদস্য:", "Member:")}</strong>
      ${escapeHTML(loan.memberName || "")}
      <br>

      <strong>${tr("মোট আদায়যোগ্য:", "Total Payable:")}</strong>
      ${money(getLoanTotalPayable(loan))}
      <br>

      <strong>${tr("আগে আদায়:", "Already Paid:")}</strong>
      ${money(getLoanPaid(loan))}
      <br>

      <strong>${tr("বর্তমান বকেয়া:", "Outstanding Due:")}</strong>
      ${money(due)}
    `;

    typeInput.value = "installment";
    amountInput.value = "";
    amountInput.readOnly = false;

    panel.style.display = "block";

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // =======================================================
  // 21. REPAYMENT TYPE CHANGE
  // =======================================================

  function updateRepaymentType() {
    const typeInput = document.getElementById("repayment-type");
    const amountInput = document.getElementById("repayment-amount");

    if (!typeInput || !amountInput || !selectedRepaymentLoanId) {
      return;
    }

    const loan = getLoans().find(item =>
      String(item.id) === String(selectedRepaymentLoanId)
    );

    if (!loan) return;

    const due = getLoanDue(loan);

    if (typeInput.value === "full") {
      amountInput.value = due.toFixed(2);
      amountInput.readOnly = true;
    } else {
      amountInput.value = "";
      amountInput.readOnly = false;
    }
  }

  // =======================================================
  // 22. SEARCH
  // =======================================================

  function searchLoans(value) {
    const keyword = String(value || "").toLowerCase().trim();

    const loans = getActiveLoans().filter(loan => {
      const searchable = [
        loan.loanNumber,
        loan.memberName,
        loan.memberNo,
        loan.memberPhone,
        loan.accountName
      ].join(" ").toLowerCase();

      return searchable.includes(keyword);
    });

    const area = document.getElementById("loan-table-area");
    if (!area) return;

    if (!loans.length) {
      area.innerHTML = `
        <div class="loan-empty">
          ${tr("কোনো তথ্য পাওয়া যায়নি।", "No matching records found.")}
        </div>
      `;
      return;
    }

    area.innerHTML = renderFilteredLoanTable(loans);
  }

  function renderFilteredLoanTable(loans) {
    return `
      <div class="loan-table-wrapper">
        <table class="loan-table">

          <thead>
            <tr>
              <th>${tr("ঋণ নম্বর", "Loan No.")}</th>
              <th>${tr("সদস্য", "Member")}</th>
              <th>${tr("ঋণের পরিমাণ", "Loan Amount")}</th>
              <th>${tr("লাভ", "Profit")}</th>
              <th>${tr("মোট আদায়যোগ্য", "Total Payable")}</th>
              <th>${tr("আদায়", "Paid")}</th>
              <th>${tr("বকেয়া", "Due")}</th>
              <th>${tr("হিসাব", "Account")}</th>
              <th>${tr("তারিখ", "Date")}</th>
              <th>${tr("অবস্থা", "Status")}</th>
              <th>${tr("কার্যক্রম", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            ${loans.map(loan => {
              const due = getLoanDue(loan);
              const paid = getLoanPaid(loan);

              return `
                <tr>
                  <td>${escapeHTML(loan.loanNumber || "")}</td>

                  <td>
                    <strong>${escapeHTML(loan.memberName || "")}</strong>
                    <small>${escapeHTML(loan.memberNo || "")}</small>
                  </td>

                  <td>${money(loan.amount)}</td>
                  <td>${money(loan.profit)}</td>
                  <td>${money(getLoanTotalPayable(loan))}</td>
                  <td>${money(paid)}</td>
                  <td>${money(due)}</td>
                  <td>${escapeHTML(loan.accountName || "")}</td>
                  <td>${escapeHTML(loan.date || "")}</td>

                  <td>
                    ${due <= 0.009
                      ? `<span class="loan-status paid">${tr("সম্পূর্ণ আদায়", "Paid")}</span>`
                      : `<span class="loan-status active">${tr("চলমান", "Active")}</span>`
                    }
                  </td>

                  <td>
                    ${due > 0.009
                      ? `<button
                          type="button"
                          class="loan-repay-btn"
                          data-loan-id="${escapeHTML(loan.id)}">
                          ${tr("টাকা আদায়", "Repay")}
                        </button>`
                      : tr("সম্পন্ন", "Completed")
                    }
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>

        </table>
      </div>
    `;
  }

  // =======================================================
  // 23. EVENTS
  // =======================================================

  function attachEvents() {
    const newButton = document.getElementById("loan-new-btn");
    const formPanel = document.getElementById("loan-form-panel");

    if (newButton && formPanel) {
      newButton.onclick = () => {
        formPanel.style.display =
          formPanel.style.display === "none" ? "block" : "none";

        if (formPanel.style.display === "block") {
          formPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }
      };
    }

    const cancelButton = document.getElementById("loan-cancel-btn");

    if (cancelButton) {
      cancelButton.onclick = () => {
        formPanel.style.display = "none";
      };
    }

    const loanForm = document.getElementById("loan-form");

    if (loanForm) {
      loanForm.onsubmit = event => {
        event.preventDefault();

        const data = {
          memberId: document.getElementById("loan-member").value,
          accountId: document.getElementById("loan-fund-account").value,
          amount: Number(document.getElementById("loan-amount").value),
          profitType: document.getElementById("loan-profit-type").value,
          profitValue: Number(document.getElementById("loan-profit-value").value || 0),
          date: document.getElementById("loan-date").value,
          note: document.getElementById("loan-note").value.trim()
        };

        if (!data.memberId || !data.accountId || !data.date) {
          alert(tr(
            "সব প্রয়োজনীয় তথ্য পূরণ করুন।",
            "Please complete all required fields."
          ));
          return;
        }

        if (!validAmount(data.amount)) {
          alert(tr(
            "সঠিক ঋণের পরিমাণ লিখুন।",
            "Enter a valid loan amount."
          ));
          return;
        }

        if (!Number.isFinite(data.profitValue) || data.profitValue < 0) {
          alert(tr(
            "সঠিক লাভের পরিমাণ লিখুন।",
            "Enter a valid profit value."
          ));
          return;
        }

        const success = createLoanAndDisbursement(data);

        if (success) {
          alert(tr(
            "ঋণ সফলভাবে প্রদান করা হয়েছে।",
            "Loan successfully disbursed."
          ));

          renderLoansPage(currentContainer);
        }
      };
    }

    [
      "loan-amount",
      "loan-profit-type",
      "loan-profit-value"
    ].forEach(id => {
      const element = document.getElementById(id);

      if (element) {
        element.addEventListener("input", updateLoanCalculation);
        element.addEventListener("change", updateLoanCalculation);
      }
    });

    const fundSelect = document.getElementById("loan-fund-account");

    if (fundSelect) {
      fundSelect.addEventListener("change", updateFundBalanceDisplay);
    }

    const searchInput = document.getElementById("loan-search");

    if (searchInput) {
      searchInput.addEventListener("input", event => {
        searchLoans(event.target.value);
      });
    }

    const tableArea = document.getElementById("loan-table-area");

    if (tableArea) {
      tableArea.addEventListener("click", event => {
        const button = event.target.closest(".loan-repay-btn");

        if (!button) return;

        openRepaymentForm(button.dataset.loanId);
      });
    }

    const repaymentType = document.getElementById("repayment-type");

    if (repaymentType) {
      repaymentType.addEventListener("change", updateRepaymentType);
    }

    const repaymentCancel = document.getElementById("repayment-cancel-btn");

    if (repaymentCancel) {
      repaymentCancel.onclick = () => {
        document.getElementById("loan-repayment-panel").style.display = "none";
        selectedRepaymentLoanId = null;
      };
    }

    const repaymentForm = document.getElementById("loan-repayment-form");

    if (repaymentForm) {
      repaymentForm.onsubmit = event => {
        event.preventDefault();

        if (!selectedRepaymentLoanId) return;

        const data = {
          loanId: selectedRepaymentLoanId,
          repaymentType: document.getElementById("repayment-type").value,
          accountId: document.getElementById("repayment-account").value,
          amount: Number(document.getElementById("repayment-amount").value),
          date: document.getElementById("repayment-date").value,
          note: document.getElementById("repayment-note").value.trim()
        };

        if (!data.accountId || !data.date) {
          alert(tr(
            "সব প্রয়োজনীয় তথ্য পূরণ করুন।",
            "Please complete all required fields."
          ));
          return;
        }

        if (!validAmount(data.amount)) {
          alert(tr(
            "সঠিক আদায়ের পরিমাণ লিখুন।",
            "Enter a valid repayment amount."
          ));
          return;
        }

        const success = saveLoanRepayment(data);

        if (success) {
          alert(tr(
            "ঋণের টাকা সফলভাবে আদায় হয়েছে।",
            "Loan repayment saved successfully."
          ));

          selectedRepaymentLoanId = null;
          renderLoansPage(currentContainer);
        }
      };
    }

    const backButton = document.getElementById("loan-back-btn");

    if (backButton) {
      backButton.onclick = () => {
        if (typeof window.showPage === "function") {
          window.showPage("dashboard");
        } else if (typeof window.renderDashboard === "function") {
          window.renderDashboard();
        }
      };
    }

    updateLoanCalculation();
    updateFundBalanceDisplay();
  }

  // =======================================================
  // 24. PUBLIC API
  // =======================================================

  window.getLoans = getLoans;

  window.getLoanDisbursements = getLoanDisbursements;

  window.getLoanRepayments = getLoanRepayments;

  window.getLoanTotalDisbursed = function() {
    return getLoanDisbursements()
      .filter(item =>
        item.status !== "cancelled" &&
        item.status !== "reversed"
      )
      .reduce((total, item) =>
        total + Number(item.amount || 0), 0
      );
  };

  window.getLoanTotalRepaid = function() {
    return getLoanRepayments()
      .filter(item =>
        item.status !== "cancelled" &&
        item.status !== "reversed"
      )
      .reduce((total, item) =>
        total + Number(item.amount || 0), 0
      );
  };

  window.getLoanTotalDue = function() {
    return getActiveLoans().reduce((total, loan) =>
      total + getLoanDue(loan), 0
    );
  };

  window.renderLoansPage = renderLoansPage;

  window.refreshLoansPage = function() {
    if (currentContainer &&
        currentContainer.isConnected) {
      renderLoansPage(currentContainer);
    }
  };

})();