
/* =====================================================
   BATSORIK ERP
   RESET TEST DATA
   Backup + Safe Test Data Reset
===================================================== */

(() => {
  "use strict";

  const FUND_KEY = "batsorik-erp-fund-accounts";
  const DEFAULT_CASH_ID = "FUND-CASH-001";

  // পরীক্ষার হিসাবের Storage Keys
  const TEST_KEYS = [
    "batsorik-erp-savings",
    "batsorik-erp-loans",
    "batsorik-erp-loan-disbursements",
    "batsorik-erp-fund-transfers"
  ];

  function downloadBackup() {
    const backup = {};

    // সব LocalStorage ডেটার ব্যাকআপ
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      backup[key] = localStorage.getItem(key);
    }

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      "batsorik-erp-backup-" +
      new Date().toISOString().slice(0, 10) +
      ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  function resetTestData() {
    const confirmed = confirm(
      "সতর্কতা!\n\n" +
      "পরীক্ষার সঞ্চয়, ঋণ, ঋণ বিতরণ এবং ফান্ড ট্রান্সফারের রেকর্ড মুছে যাবে।\n\n" +
      "সদস্যদের তালিকা এবং ডিফল্ট নগদ অ্যাকাউন্ট রাখা হবে।\n\n" +
      "আপনি কি এগিয়ে যেতে চান?"
    );

    if (!confirmed) return;

    try {
      // ১. আগে সম্পূর্ণ ব্যাকআপ
      downloadBackup();

      // ২. ডিফল্ট নগদ অ্যাকাউন্ট সংরক্ষণ
      let accounts = [];

      try {
        accounts = JSON.parse(
          localStorage.getItem(FUND_KEY) || "[]"
        );
      } catch (error) {
        throw new Error("ফান্ড অ্যাকাউন্টের ডেটা পড়া যায়নি।");
      }

      const defaultCash = accounts.find(
        account => account.id === DEFAULT_CASH_ID
      );

      if (!defaultCash) {
        throw new Error(
          "ডিফল্ট নগদ অ্যাকাউন্ট পাওয়া যায়নি। কোনো ডেটা মোছা হয়নি।"
        );
      }

      // ৩. পরীক্ষার ট্রানজেকশন মুছে ফেলা
      TEST_KEYS.forEach(key => {
        localStorage.removeItem(key);
      });

      // ৪. শুধু ডিফল্ট নগদ অ্যাকাউন্ট রাখা
      localStorage.setItem(
        FUND_KEY,
        JSON.stringify([defaultCash])
      );

      // ৫. অন্যান্য মডিউলকে আপডেটের খবর দেওয়া
      window.dispatchEvent(
        new Event("batsorik-loan-disbursement-changed")
      );

      window.dispatchEvent(
        new Event("batsorik-fund-balance-changed")
      );

      alert(
        "পরীক্ষার নির্ধারিত ডেটা মুছে ফেলা হয়েছে।\n\n" +
        "সদস্যদের তালিকা এবং ডিফল্ট নগদ অ্যাকাউন্ট রাখা হয়েছে।\n\n" +
        "ব্যাকআপ ফাইল ডাউনলোড হয়েছে।\n\n" +
        "পেজটি Reload করুন।"
      );

      location.reload();

    } catch (error) {
      alert("সমস্যা হয়েছে: " + error.message);
    }
  }

  // ৬. Reset Button তৈরি
  function createResetButton() {
    if (document.getElementById("reset-test-data-btn")) return;

    const button = document.createElement("button");

    button.id = "reset-test-data-btn";
    button.type = "button";
    button.textContent = "পরীক্ষার ডেটা মুছুন";

    button.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 99999;
      background: #dc2626;
      color: white;
      border: none;
      border-radius: 8px;
      padding: 12px 18px;
      font-size: 14px;
      font-weight: bold;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;

    button.addEventListener("click", resetTestData);

    document.body.appendChild(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      createResetButton
    );
  } else {
    createResetButton();
  }

})();
