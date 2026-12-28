
/* =====================================
   Batsorik Somobay ERP
   Calendar Slider
   বাংলা • English • Hijri
===================================== */

(() => {
  "use strict";

  const banglaMonths = [
    "বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ",
    "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ",
    "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"
  ];

  const banglaDigits = "০১২৩৪৫৬৭৮৯";

  function toBanglaDigits(value) {
    return String(value).replace(/\d/g, digit =>
      banglaDigits[Number(digit)]
    );
  }

  // বাংলাদেশের সংশোধিত বাংলা ক্যালেন্ডার
  function getBanglaDate(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    // বাংলা নববর্ষ: ১৪ এপ্রিল
    const newYearPassed =
      month > 3 || (month === 3 && day >= 14);

    const banglaYear = year - 593 - (newYearPassed ? 0 : 1);

    const start = new Date(
      newYearPassed ? year : year - 1,
      3, 14
    );

    const dayOfYear = Math.floor(
      (new Date(year, month, day) - start) / 86400000
    );

    const monthLengths = [
      31, 31, 31, 31, 31, 30,
      30, 30, 30, 30, 30, 30
    ];

    let remaining = dayOfYear;
    let banglaMonthIndex = 0;

    while (
      banglaMonthIndex < 11 &&
      remaining >= monthLengths[banglaMonthIndex]
    ) {
      remaining -= monthLengths[banglaMonthIndex];
      banglaMonthIndex++;
    }

    // ফাল্গুন মাসের দৈর্ঘ্য অধিবর্ষে এক দিন বেশি
    if (
      banglaMonthIndex === 11 &&
      new Date(year, 1, 29).getMonth() === 1 &&
      remaining >= 29
    ) {
      remaining = 29;
    }

    return (
      toBanglaDigits(remaining + 1) + " " +
      banglaMonths[banglaMonthIndex] + " " +
      toBanglaDigits(banglaYear)
    );
  }

  function getEnglishDate(date) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Dhaka"
    }).format(date);
  }

  function getHijriDate(date) {
    try {
      return new Intl.DateTimeFormat("bn-BD-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric",
        calendar: "islamic-umalqura",
        timeZone: "Asia/Dhaka"
      }).format(date);
    } catch (error) {
      return "এই ব্রাউজারে হিজরি তারিখ পাওয়া যায়নি";
    }
  }

  const calendars = [
    {
      name: "বাংলা তারিখ",
      getDate: getBanglaDate
    },
    {
      name: "English Date",
      getDate: getEnglishDate
    },
    {
      name: "হিজরি তারিখ",
      getDate: getHijriDate
    }
  ];

  function initializeCalendarSlider() {
    const typeElement = document.getElementById("date-type");
    const valueElement = document.getElementById("date-value");
    const previousButton = document.getElementById("prev-date");
    const nextButton = document.getElementById("next-date");

    if (
      !typeElement ||
      !valueElement ||
      !previousButton ||
      !nextButton
    ) {
      return;
    }

    let activeIndex = 0;

    function renderDate() {
      const now = new Date();
      const calendar = calendars[activeIndex];

      typeElement.textContent = calendar.name;
      valueElement.textContent = calendar.getDate(now);
    }

    function showNext() {
      activeIndex = (activeIndex + 1) % calendars.length;
      renderDate();
    }

    function showPrevious() {
      activeIndex =
        (activeIndex - 1 + calendars.length) % calendars.length;
      renderDate();
    }

    previousButton.addEventListener("click", showPrevious);
    nextButton.addEventListener("click", showNext);

    renderDate();

    // প্রতি ৫ সেকেন্ডে ক্যালেন্ডার বদলাবে
    window.setInterval(showNext, 5000);

    // নতুন দিন শুরু হলে তারিখ রিফ্রেশ
    window.setInterval(renderDate, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeCalendarSlider
    );
  } else {
    initializeCalendarSlider();
  }
})();
