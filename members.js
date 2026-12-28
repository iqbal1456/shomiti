
/* ==========================================
   BATSORIK ERP - MEMBER MANAGEMENT
   Member Registration, Search, Edit & Delete
   Bangla + English
========================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "batsorik-erp-members";

  const translations = {
    bn: {
      title: "সদস্য ব্যবস্থাপনা",
      description: "সমিতির সকল সদস্যের তথ্য পরিচালনা করুন।",
      add: "নতুন সদস্য",
      search: "নাম, সদস্য নম্বর, পাসবই নম্বর বা মোবাইল দিয়ে খুঁজুন...",
      name: "সদস্যের নাম",
      father: "পিতা / স্বামীর নাম",
      phone: "মোবাইল নম্বর",
      passbook: "পাসবই নম্বর",
      nid: "জাতীয় পরিচয়পত্র নম্বর",
      date: "সদস্য হওয়ার তারিখ",
      address: "সম্পূর্ণ ঠিকানা",
      nominee: "নমিনির নাম",
      nomineePhone: "নমিনির মোবাইল",
      photo: "সদস্যের ছবি",
      save: "সদস্য সংরক্ষণ",
      update: "তথ্য আপডেট",
      cancel: "বাতিল",
      list: "সদস্য তালিকা",
      memberNo: "সদস্য নম্বর",
      actions: "কার্যক্রম",
      edit: "এডিট",
      delete: "ডিলিট",
      empty: "কোনো সদস্য পাওয়া যায়নি।",
      total: "মোট সদস্য",
      required: "সদস্যের নাম ও মোবাইল নম্বর দিতে হবে।",
      confirmDelete: "আপনি কি এই সদস্যকে ডিলিট করতে চান?",
      saved: "সদস্যের তথ্য সংরক্ষণ হয়েছে।",
      updated: "সদস্যের তথ্য আপডেট হয়েছে।",
      photoError: "ছবির সাইজ ১ MB-এর কম হতে হবে।",
      all: "সকল সদস্য"
    },

    en: {
      title: "Member Management",
      description: "Manage all society member information.",
      add: "Add New Member",
      search: "Search by name, member ID, passbook number or phone...",
      name: "Member Name",
      father: "Father / Husband Name",
      phone: "Mobile Number",
      passbook: "Passbook Number",
      nid: "National ID Number",
      date: "Joining Date",
      address: "Full Address",
      nominee: "Nominee Name",
      nomineePhone: "Nominee Phone",
      photo: "Member Photo",
      save: "Save Member",
      update: "Update Information",
      cancel: "Cancel",
      list: "Member List",
      memberNo: "Member ID",
      actions: "Actions",
      edit: "Edit",
      delete: "Delete",
      empty: "No members found.",
      total: "Total Members",
      required: "Member name and phone number are required.",
      confirmDelete: "Do you want to delete this member?",
      saved: "Member information saved.",
      updated: "Member information updated.",
      photoError: "Photo must be smaller than 1 MB.",
      all: "All Members"
    }
  };

  let editingId = null;

  function getLanguage() {
    return document.documentElement.lang === "en" ? "en" : "bn";
  }

  function text(key) {
    return translations[getLanguage()][key] || key;
  }

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function getMembers() {
    try {
      const data = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Member data error:", error);
      return [];
    }
  }

  function saveMembers(members) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(members)
    );
  }

  function generateMemberNo() {
    const members = getMembers();
    const nextNumber = members.length + 1;

    return "BS-" + String(nextNumber).padStart(4, "0");
  }

  function renderMembersPage(container) {
    editingId = null;

    container.innerHTML = `
      <div class="member-module">

        <div class="member-heading">
          <div>
            <h2>${text("title")}</h2>
            <p>${text("description")}</p>
          </div>

          <button
            type="button"
            class="primary-btn"
            id="member-add-btn">
            + ${text("add")}
          </button>
        </div>

        <div class="member-summary">
          <div class="member-summary-card">
            <span>${text("total")}</span>
            <strong id="member-total">${getMembers().length}</strong>
          </div>
        </div>

        <div class="member-form-panel" id="member-form-panel" hidden>

          <h3 id="member-form-title">${text("add")}</h3>

          <form id="member-form">

            <div class="member-form-grid">

              <label>
                ${text("name")} *
                <input name="name" required maxlength="100">
              </label>

              <label>
                ${text("father")}
                <input name="father" maxlength="100">
              </label>

              <label>
                ${text("phone")} *
                <input
                  name="phone"
                  type="tel"
                  required
                  maxlength="20">
              </label>

              <label>
                ${text("passbook")}
                <input
                  type="text"
                  name="passbookNumber"
                  maxlength="40"
                  placeholder="${text("passbook")}">
              </label>

              <label>
                ${text("nid")}
                <input name="nid" maxlength="30">
              </label>

              <label>
                ${text("date")}
                <input name="joinDate" type="date">
              </label>

              <label>
                ${text("nominee")}
                <input name="nominee" maxlength="100">
              </label>

              <label>
                ${text("nomineePhone")}
                <input
                  name="nomineePhone"
                  type="tel"
                  maxlength="20">
              </label>

              <label>
                ${text("photo")}
                <input
                  name="photo"
                  type="file"
                  accept="image/*">
              </label>

              <label class="member-address-field">
                ${text("address")}
                <textarea
                  name="address"
                  rows="3"
                  maxlength="500"></textarea>
              </label>

            </div>

            <div class="member-form-actions">

              <button
                type="submit"
                class="primary-btn"
                id="member-save-btn">
                ${text("save")}
              </button>

              <button
                type="button"
                class="member-cancel-btn"
                id="member-cancel-btn">
                ${text("cancel")}
              </button>

            </div>

          </form>
        </div>

        <div class="member-list-panel">

          <div class="member-list-heading">

            <h3>${text("list")}</h3>

            <input
              type="search"
              id="member-search"
              placeholder="${text("search")}">

          </div>

          <div class="member-table-wrapper">

            <table class="member-table">

              <thead>
                <tr>
                  <th>${text("memberNo")}</th>
                  <th>${text("passbook")}</th>
                  <th>${text("name")}</th>
                  <th>${text("phone")}</th>
                  <th>${text("date")}</th>
                  <th>${text("actions")}</th>
                </tr>
              </thead>

              <tbody id="member-table-body"></tbody>

            </table>

          </div>

        </div>

      </div>
    `;

    bindEvents(container);
    renderMemberTable(container);
  }

  function renderMemberTable(container) {
    const tbody = container.querySelector(
      "#member-table-body"
    );

    const search = container.querySelector(
      "#member-search"
    );

    if (!tbody) return;

    const keyword = (
      search?.value || ""
    ).trim().toLowerCase();

    const members = getMembers().filter(member => {

      const searchable = [
        member.memberNo,
        member.name,
        member.phone,
        member.passbookNumber,
        member.nid
      ].join(" ").toLowerCase();

      return searchable.includes(keyword);
    });

    if (members.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="member-empty">
            ${text("empty")}
          </td>
        </tr>
      `;

      return;
    }

    tbody.innerHTML = members.map(member => `
      <tr>

        <td>${escapeHTML(member.memberNo)}</td>

        <td>
          ${escapeHTML(member.passbookNumber || "-")}
        </td>

        <td>${escapeHTML(member.name)}</td>

        <td>${escapeHTML(member.phone)}</td>

        <td>${escapeHTML(member.joinDate || "-")}</td>

        <td>
          <div class="member-action-buttons">

            <button
              type="button"
              class="member-edit-btn"
              data-edit="${escapeHTML(member.id)}">
              ${text("edit")}
            </button>

            <button
              type="button"
              class="member-delete-btn"
              data-delete="${escapeHTML(member.id)}">
              ${text("delete")}
            </button>

          </div>
        </td>

      </tr>
    `).join("");
  }

  function resetForm(container) {
    const form = container.querySelector("#member-form");

    if (form) form.reset();

    editingId = null;

    const panel = container.querySelector(
      "#member-form-panel"
    );

    if (panel) panel.hidden = true;
  }

  function bindEvents(container) {
    if (container.dataset.memberEvents === "ready") {
      return;
    }

    container.dataset.memberEvents = "ready";

    container.addEventListener("click", event => {

      const addButton = event.target.closest(
        "#member-add-btn"
      );

      const cancelButton = event.target.closest(
        "#member-cancel-btn"
      );

      const editButton = event.target.closest(
        "[data-edit]"
      );

      const deleteButton = event.target.closest(
        "[data-delete]"
      );

      if (addButton) {

        editingId = null;

        const form = container.querySelector(
          "#member-form"
        );

        form.reset();

        container.querySelector(
          "#member-form-title"
        ).textContent = text("add");

        container.querySelector(
          "#member-save-btn"
        ).textContent = text("save");

        container.querySelector(
          "#member-form-panel"
        ).hidden = false;

        return;
      }

      if (cancelButton) {
        resetForm(container);
        return;
      }

      if (editButton) {
        editMember(container, editButton.dataset.edit);
        return;
      }

      if (deleteButton) {
        deleteMember(container, deleteButton.dataset.delete);
      }
    });

    container.addEventListener("input", event => {

      if (event.target.id === "member-search") {
        renderMemberTable(container);
      }

    });

    container.addEventListener("submit", async event => {

      if (event.target.id !== "member-form") return;

      event.preventDefault();

      const form = event.target;
      const formData = new FormData(form);

      const name = String(
        formData.get("name") || ""
      ).trim();

      const phone = String(
        formData.get("phone") || ""
      ).trim();

      if (!name || !phone) {
        alert(text("required"));
        return;
      }

      const photoFile = formData.get("photo");
      let photo = "";

      if (photoFile && photoFile.size > 0) {

        if (photoFile.size > 1024 * 1024) {
          alert(text("photoError"));
          return;
        }

        photo = await readPhoto(photoFile);
      }

      const members = getMembers();

      const memberData = {

        name,

        father: String(
          formData.get("father") || ""
        ).trim(),

        phone,

        passbookNumber: String(
          formData.get("passbookNumber") || ""
        ).trim(),

        nid: String(
          formData.get("nid") || ""
        ).trim(),

        joinDate: String(
          formData.get("joinDate") || ""
        ),

        nominee: String(
          formData.get("nominee") || ""
        ).trim(),

        nomineePhone: String(
          formData.get("nomineePhone") || ""
        ).trim(),

        address: String(
          formData.get("address") || ""
        ).trim()
      };

      if (editingId) {

        const index = members.findIndex(
          member => member.id === editingId
        );

        if (index !== -1) {

          members[index] = {
            ...members[index],
            ...memberData,
            photo: photo || members[index].photo || ""
          };

        }

        alert(text("updated"));

      } else {

        members.push({

          id: "member-" + Date.now(),

          memberNo: generateMemberNo(),

          ...memberData,

          photo,

          createdAt: new Date().toISOString()

        });

        alert(text("saved"));
      }

      saveMembers(members);

      renderMembersPage(container);

    });

  }

  function readPhoto(file) {

    return new Promise((resolve, reject) => {

      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.onerror = () => reject(reader.error);

      reader.readAsDataURL(file);

    });

  }

  function editMember(container, id) {

    const member = getMembers().find(
      item => item.id === id
    );

    if (!member) return;

    editingId = id;

    const form = container.querySelector(
      "#member-form"
    );

    Object.keys(member).forEach(key => {

      const input = form.elements.namedItem(key);

      if (input && input.type !== "file") {
        input.value = member[key] || "";
      }

    });

    container.querySelector(
      "#member-form-title"
    ).textContent = text("edit");

    container.querySelector(
      "#member-save-btn"
    ).textContent = text("update");

    container.querySelector(
      "#member-form-panel"
    ).hidden = false;

    container.querySelector(
      "#member-form-panel"
    ).scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  }

  function deleteMember(container, id) {

    if (!confirm(text("confirmDelete"))) return;

    const members = getMembers().filter(
      member => member.id !== id
    );

    saveMembers(members);

    renderMemberTable(container);

    const total = container.querySelector(
      "#member-total"
    );

    if (total) {
      total.textContent = members.length;
    }

  }

  // Make function available to app.js
  window.renderMembersPage = renderMembersPage;

})();
