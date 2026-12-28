
/* ==========================================
   BATSORIK COOPERATIVE SOCIETY ERP
   Main Application JavaScript
   Bangla & English Language System
   Total Current Balance Integration
========================================== */

"use strict";

/* ==========================================
   1. LANGUAGE TRANSLATIONS
========================================== */

const translations = {
  bn: {
    dashboard: "ড্যাশবোর্ড",
    members: "সদস্য তালিকা",
    savings: "সঞ্চয়",
    investment: "বিনিয়োগ ও তহবিল",
    loans: "ঋণ ব্যবস্থাপনা",
    accounts: "হিসাব ব্যবস্থাপনা",
    reports: "রিপোর্ট",
    settings: "সেটিংস",

    totalMembers: "মোট সদস্য",
    totalSavings: "মোট সঞ্চয়",
    totalLoans: "মোট ঋণ",
    cashBalance: "মোট বর্তমান ব্যালেন্স",

    recentTransactions: "সাম্প্রতিক লেনদেন",
    welcome: "বাৎসরিক সমবায় সমিতিতে স্বাগতম",
    greeting: "স্বাগতম",
    bannerTitle: "আপনার সমিতির আজকের চিত্র",
    bannerText: "সদস্য, সঞ্চয় ও লেনদেন এক জায়গায় পরিচালনা করুন।",

    notice: "এটি একটি প্রাথমিক ডেমো। প্রকৃত আর্থিক লেনদেনের পূর্বে একটি সুরক্ষিত সার্ভার এবং ডেটাবেস সংযুক্ত করতে হবে।",

    registeredMembers: "নিবন্ধিত সদস্য",
    savingsDescription: "সঞ্চয় জমা - উত্তোলন",
    investmentPageTitle: "বিনিয়োগ ও তহবিল ব্যবস্থাপনা",
    investmentPageDescription: "সমিতির নিজস্ব বিনিয়োগ, বাইরের বিনিয়োগকারী, ব্যাংক ও বিভিন্ন তহবিলের হিসাব পরিচালনা করুন।",
    loanDescription: "বকেয়া ঋণের হিসাব",
    cashDescription: "নগদ + ব্যাংক + অন্যান্য সক্রিয় তহবিল",

    quickActions: "দ্রুত কাজ",
    quickActionsSubtitle: "প্রায় ব্যবহৃত কার্যক্রম",

    newMember: "নতুন সদস্য",
    memberRegistration: "সদস্য নিবন্ধন",
    depositSavings: "সঞ্চয় জমা",
    depositEntry: "জমার এন্ট্রি",
    loanManagement: "ঋণ ব্যবস্থাপনা",
    loanAndInstallment: "ঋণ ও কিস্তি",
    newExpense: "নতুন ব্যয়",
    expenseEntry: "খরচের হিসাব",

    latestEntries: "সর্বশেষ এন্ট্রিগুলো",
    viewAll: "সব দেখুন",
    noTransactions: "এখানে কোনো লেনদেন নেই",

    societyName: "বাৎসরিক সমবায় সমিতি",
    appSubtitle: "সমবায় সমিতি ব্যবস্থাপনা",

    membersPageTitle: "সদস্য ব্যবস্থাপনা",
    membersPageDescription: "এখানে সমিতির সকল সদস্যের তথ্য দেখা ও পরিচালনা করা যাবে।",

    savingsPageTitle: "সঞ্চয় ব্যবস্থাপনা",
    savingsPageDescription: "সদস্যদের সঞ্চয় জমা, উত্তোলন ও হিসাব পরিচালনা করুন।",

    loansPageTitle: "ঋণ ব্যবস্থাপনা",
    loansPageDescription: "ঋণ আবেদন, অনুমোদন, কিস্তি ও বকেয়া হিসাব পরিচালনা করুন।",

    accountsPageTitle: "হিসাব ব্যবস্থাপনা",
    accountsPageDescription: "সমিতির আয়, ব্যয়, নগদ ও ব্যাংক হিসাব পরিচালনা করুন।",

    reportsPageTitle: "রিপোর্ট ব্যবস্থাপনা",
    reportsPageDescription: "দৈনিক, মাসিক ও বার্ষিক আর্থিক রিপোর্ট দেখুন।",

    settingsPageTitle: "সেটিংস",
    settingsPageDescription: "সমিতির নাম, তথ্য ও সফটওয়্যারের সেটিংস পরিচালনা করুন.",
    newTransaction: "নতুন লেনদেন",
  },

  en: {
    dashboard: "Dashboard",
    members: "Members",
    savings: "Savings",
    investment: "Investment & Fund Management",
    loans: "Loan Management",
    accounts: "Accounts",
    reports: "Reports",
    settings: "Settings",

    totalMembers: "Total Members",
    totalSavings: "Total Savings",
    totalLoans: "Outstanding Loans",
    cashBalance: "Total Current Balance",

    recentTransactions: "Recent Transactions",
    welcome: "Welcome to Batsorik Cooperative Society",
    greeting: "Welcome",
    bannerTitle: "Your Society at a Glance",
    bannerText: "Manage members, savings and transactions in one place.",

    notice: "This is an initial prototype. A secure server and database must be connected before real financial transactions.",

    registeredMembers: "Registered Members",
    savingsDescription: "Savings Deposits - Withdrawals",
    investmentPageTitle: "Investment & Fund Management",
    investmentPageDescription: "Manage society investments, external investors, bank accounts and funds.",
    loanDescription: "Outstanding Loan Records",
    cashDescription: "Cash + Bank + Other Active Funds",

    quickActions: "Quick Actions",
    quickActionsSubtitle: "Frequently Used Activities",

    newMember: "New Member",
    memberRegistration: "Member Registration",
    depositSavings: "Savings Deposit",
    depositEntry: "Deposit Entry",
    loanManagement: "Loan Management",
    loanAndInstallment: "Loans & Installments",
    newExpense: "New Expense",
    expenseEntry: "Expense Entry",

    latestEntries: "Latest Entries",
    viewAll: "View All",
    noTransactions: "No transactions yet",

    societyName: "Batsorik Cooperative Society",
    appSubtitle: "Cooperative Society Management",

    membersPageTitle: "Member Management",
    membersPageDescription: "View and manage all society members here.",

    savingsPageTitle: "Savings Management",
    savingsPageDescription: "Manage member savings deposits, withdrawals and records.",

    loansPageTitle: "Loan Management",
    loansPageDescription: "Manage loan applications, approvals, installments and dues.",

    accountsPageTitle: "Account Management",
    accountsPageDescription: "Manage society income, expenses, cash and bank accounts.",

    reportsPageTitle: "Reports Management",
    reportsPageDescription: "View daily, monthly and yearly financial reports.",

    settingsPageTitle: "Settings",
    settingsPageDescription: "Manage society information and software settings.",
    newTransaction: "New Transaction",
  }
};


/* ==========================================
   2. APPLICATION STATE
========================================== */

let currentLanguage =
  localStorage.getItem("erp-language") || "bn";

if (!translations[currentLanguage]) {
  currentLanguage = "bn";
}

let currentPage = "dashboard";


/* ==========================================
   3. LANGUAGE HELPER
========================================== */

function t(key) {
  return translations[currentLanguage][key] ||
         translations.bn[key] ||
         key;
}


/* ==========================================
   4. DASHBOARD NUMBER FORMAT
========================================== */

function formatDashboardNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return new Intl.NumberFormat(
    currentLanguage === "bn" ? "bn-BD" : "en-US",
    {
      maximumFractionDigits: 2
    }
  ).format(number);
}


function formatDashboardCurrency(value) {
  return "৳ " + formatDashboardNumber(value);
}


/* ==========================================
   5. DASHBOARD MEMBER COUNT
========================================== */

function getDashboardMemberCount() {
  try {
    const savedMembers =
      localStorage.getItem("batsorik-erp-members");

    if (!savedMembers) return 0;

    const members = JSON.parse(savedMembers);

    if (!Array.isArray(members)) return 0;

    return members.length;

  } catch (error) {
    console.error("Dashboard member count error:", error);
    return 0;
  }
}


/* ==========================================
   6. DASHBOARD TOTAL SAVINGS
   Total Deposits - Total Withdrawals
========================================== */

function getDashboardSavingsTotal() {

  if (typeof window.getSavingsTotalForFund === "function") {
    try {
      const total = Number(
        window.getSavingsTotalForFund()
      );

      if (Number.isFinite(total)) {
        return total;
      }

    } catch (error) {
      console.error("Savings API error:", error);
    }
  }

  try {
    const savedTransactions =
      localStorage.getItem("batsorik-erp-savings");

    if (!savedTransactions) return 0;

    const transactions = JSON.parse(savedTransactions);

    if (!Array.isArray(transactions)) return 0;

    let totalDeposits = 0;
    let totalWithdrawals = 0;

    transactions.forEach(transaction => {
      const amount = Number(transaction.amount) || 0;

      if (transaction.type === "deposit") {
        totalDeposits += amount;
      }

      if (transaction.type === "withdraw") {
        totalWithdrawals += amount;
      }
    });

    return totalDeposits - totalWithdrawals;

  } catch (error) {
    console.error("Dashboard savings calculation error:", error);
    return 0;
  }
}


/* ==========================================
   7. DASHBOARD TOTAL CURRENT BALANCE
   Cash + Bank + Other Active Fund Accounts

   Every account balance comes from Investment API.
   Savings and loan disbursements are already included
   in the individual account balance calculation.
========================================== */

function getDashboardCashBalance() {

  if (
    typeof window.getFundAccounts !== "function" ||
    typeof window.getFundAccountBalance !== "function"
  ) {
    return null;
  }

  try {
    const accounts = window.getFundAccounts();

    if (!Array.isArray(accounts)) {
      return null;
    }

    let totalBalance = 0;
    let foundActiveAccount = false;

    accounts.forEach(account => {

      if (!account || !account.id) return;

      // নিষ্ক্রিয় হিসাব বাদ
      if (
        account.active === false ||
        account.status === "inactive"
      ) {
        return;
      }

      const balance = Number(
        window.getFundAccountBalance(account.id)
      );

      if (!Number.isFinite(balance)) {
        throw new Error(
          "Invalid balance for account: " + account.id
        );
      }

      totalBalance += balance;
      foundActiveAccount = true;

    });

    return foundActiveAccount ? totalBalance : 0;

  } catch (error) {
    console.error("Dashboard total balance error:", error);
    return null;
  }
}


/* ==========================================
   8. SHARED TOTAL BALANCE API
   Other modules can use the same calculation.
========================================== */

window.getSocietyTotalCurrentBalance =
  getDashboardCashBalance;


/* ==========================================
   9. REFRESH DASHBOARD
========================================== */

function refreshDashboard() {

  // Total Members
  const memberElement =
    document.getElementById("total-members");

  if (memberElement) {
    memberElement.textContent =
      formatDashboardNumber(getDashboardMemberCount());
  }


  // Total Savings
  const savingsElement =
    document.getElementById("total-savings");

  if (savingsElement) {
    savingsElement.textContent =
      formatDashboardCurrency(getDashboardSavingsTotal());
  }


  // Total Current Balance
  const cashElement =
    document.getElementById("cash-balance");

  if (cashElement) {

    const totalBalance = getDashboardCashBalance();

    if (totalBalance !== null) {
      cashElement.textContent =
        formatDashboardCurrency(totalBalance);
    }
  }


  // Total Loans
  const loanElement =
    document.getElementById("total-loans");

  if (
    loanElement &&
    typeof window.getLoanTotalDisbursed === "function"
  ) {
    loanElement.textContent =
      formatDashboardCurrency(
        window.getLoanTotalDisbursed()
      );
  }

}


// অন্য মডিউল থেকেও Dashboard refresh করা যাবে।
window.refreshDashboard = refreshDashboard;


/* ==========================================
   10. CHANGE LANGUAGE
========================================== */

function changeLanguage(language) {

  if (!translations[language]) return;

  currentLanguage = language;

  localStorage.setItem("erp-language", language);

  document.documentElement.lang = language;

  updateLanguage();
}


/* ==========================================
   11. UPDATE ALL LANGUAGE ELEMENTS
========================================== */

function updateLanguage() {

  const societyName =
    document.querySelector(".brand-name");

  if (societyName) {
    societyName.textContent = t("societyName");
  }


  const subtitle =
    document.getElementById("app-subtitle");

  if (subtitle) {
    subtitle.textContent = t("appSubtitle");
  }


  // Sidebar navigation
  document.querySelectorAll(".sidebar [data-page]")
    .forEach(button => {

      const page = button.dataset.page;
      const label = button.querySelector(".nav-text");

      if (label && translations[currentLanguage][page]) {
        label.textContent = t(page);
      }

    });


  // Dashboard labels
  const labels = {
    "total-members": "totalMembers",
    "total-savings": "totalSavings",
    "total-loans": "totalLoans",
    "cash-balance": "cashBalance",
    "recent-transactions": "recentTransactions"
  };

  Object.entries(labels).forEach(([id, key]) => {

    const element = document.getElementById(id);

    if (element) {
      element.dataset.label = t(key);
    }

  });


  // All data-translate elements
  document.querySelectorAll("[data-translate]")
    .forEach(element => {

      const key = element.dataset.translate;

      if (translations[currentLanguage][key]) {

        const hasChildElements =
          Array.from(element.children).length > 0;

        if (!hasChildElements) {
          element.textContent = t(key);
        }

      }

    });


  // Language button active state
  const bnButton =
    document.getElementById("lang-bn");

  const enButton =
    document.getElementById("lang-en");

  if (bnButton) {
    bnButton.classList.toggle(
      "active",
      currentLanguage === "bn"
    );
  }

  if (enButton) {
    enButton.classList.toggle(
      "active",
      currentLanguage === "en"
    );
  }


  // Re-render current page
  showPage(currentPage);

}


/* ==========================================
   12. PAGE CONTENT
========================================== */

function renderPage(page) {

  const pageContent =
    document.getElementById("page-content");

  if (!pageContent) return;


  // Member Management
  if (page === "members") {

    pageContent.hidden = false;

    if (typeof window.renderMembersPage === "function") {
      window.renderMembersPage(pageContent);
    }

    return;
  }


  // Loan Management
  if (page === "loans") {

    pageContent.hidden = false;

    if (typeof window.renderLoansPage === "function") {
      window.renderLoansPage(pageContent);
    }

    return;
  }


  // Savings Management
  if (page === "savings") {

    pageContent.hidden = false;

    if (typeof window.renderSavingsPage === "function") {
      window.renderSavingsPage(pageContent);
    }

    return;
  }


  // Investment & Fund Management
  if (page === "investment") {

    pageContent.hidden = false;

    if (typeof window.renderInvestmentPage === "function") {

      window.renderInvestmentPage(pageContent);

    } else {

      pageContent.innerHTML = `
        <h2>Investment Module Not Loaded!</h2>
        <p>Please check investment.js file and script connection.</p>
      `;
    }

    return;
  }


  // Other Page Templates
  const pageTemplates = {

    accounts: `
      <h2>${t("accountsPageTitle")}</h2>
      <p>${t("accountsPageDescription")}</p>
    `,

    reports: `
      <h2>${t("reportsPageTitle")}</h2>
      <p>${t("reportsPageDescription")}</p>
    `,

    settings: `
      <h2>${t("settingsPageTitle")}</h2>
      <p>${t("settingsPageDescription")}</p>
    `

  };

  pageContent.innerHTML = pageTemplates[page] || "";

}


/* ==========================================
   13. SHOW PAGE
========================================== */

function showPage(page) {

  const allowedPages = [
    "dashboard",
    "members",
    "savings",
    "investment",
    "loans",
    "accounts",
    "reports",
    "settings"
  ];

  if (!allowedPages.includes(page)) return;

  currentPage = page;


  // Page title
  const title =
    document.getElementById("page-title");

  if (title) {
    title.textContent = t(page);
  }


  // Dashboard sections
  const dashboardSections =
    document.querySelectorAll(
      ".notice, .welcome-banner, .stats-grid, .content-grid"
    );

  const isDashboard = page === "dashboard";

  dashboardSections.forEach(section => {
    section.hidden = !isDashboard;
  });


  // Page content
  const pageContent =
    document.getElementById("page-content");

  if (!pageContent) return;


  if (isDashboard) {

    pageContent.hidden = true;
    pageContent.innerHTML = "";

    refreshDashboard();

  } else {

    pageContent.hidden = false;

    renderPage(page);
  }


  // Sidebar active menu
  document.querySelectorAll(".sidebar [data-page]")
    .forEach(button => {

      button.classList.toggle(
        "active",
        button.dataset.page === page
      );

    });

}


/* ==========================================
   14. NAVIGATION EVENTS
========================================== */

function initializeNavigation() {

  document.querySelectorAll("[data-page]")
    .forEach(button => {

      button.addEventListener("click", () => {

        const page = button.dataset.page;

        showPage(page);

      });

    });

}


/* ==========================================
   15. LANGUAGE BUTTON EVENTS
========================================== */

function initializeLanguageButtons() {

  document.getElementById("lang-bn")
    ?.addEventListener("click", () => {
      changeLanguage("bn");
    });

  document.getElementById("lang-en")
    ?.addEventListener("click", () => {
      changeLanguage("en");
    });

}


/* ==========================================
   16. DASHBOARD AUTO REFRESH EVENTS
========================================== */

// Savings পরিবর্তন হলে Dashboard আপডেট
window.addEventListener(
  "batsorik-savings-balance-changed",
  () => {

    if (currentPage === "dashboard") {
      refreshDashboard();
    }

  }
);


// Fund balance পরিবর্তন হলে Dashboard আপডেট
window.addEventListener(
  "batsorik-fund-balance-changed",
  () => {

    if (currentPage === "dashboard") {
      refreshDashboard();
    }

  }
);


// Loan disbursement পরিবর্তন হলে Dashboard আপডেট
window.addEventListener(
  "batsorik-loan-disbursement-changed",
  () => {

    if (currentPage === "dashboard") {
      refreshDashboard();
    }

  }
);


// অন্য ট্যাব থেকে LocalStorage পরিবর্তন হলে
window.addEventListener("storage", event => {

  const relevantKeys = [
    "batsorik-erp-members",
    "batsorik-erp-savings",
    "batsorik-erp-fund-accounts",
    "batsorik-erp-fund-transfers",
    "batsorik-erp-loan-disbursements",
    "batsorik-erp-loans"
  ];

  if (
    relevantKeys.includes(event.key) &&
    currentPage === "dashboard"
  ) {
    refreshDashboard();
  }

});


// Browser-এ ফিরে এলে Dashboard আপডেট
document.addEventListener("visibilitychange", () => {

  if (
    !document.hidden &&
    currentPage === "dashboard"
  ) {
    refreshDashboard();
  }

});


/* ==========================================
   17. APPLICATION INITIALIZATION
========================================== */

function initializeApp() {

  document.documentElement.lang = currentLanguage;

  initializeNavigation();

  initializeLanguageButtons();

  updateLanguage();

  showPage("dashboard");


  // Current year
  const footerYear =
    document.getElementById("footer-year");

  if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }

}


/* ==========================================
   18. START APPLICATION
========================================== */

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializeApp
  );

} else {

  initializeApp();

}
