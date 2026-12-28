/* Fruitful — application logic */
(function () {
  "use strict";

  const DATA = window.FRUIT_DATA;
  const STORE = window.FRUIT_STORE;
  const {
    statusOf, categorySlug, saveItems, formatQty, pluralize, timeAgo,
    fullDate, escapeHtml, buildCsv, roundQty, uid, STATUS_LABELS
  } = STORE;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const SORT_LABELS = {
    "name-asc": "Name (A–Z)", "name-desc": "Name (Z–A)",
    "qty-asc": "Quantity (low to high)", "qty-desc": "Quantity (high to low)",
    "updated-desc": "Recently updated"
  };

  const dom = {
    sidebar: $("#sidebar"), sidebarBackdrop: $("#sidebarBackdrop"), menuBtn: $("#menuBtn"),
    brandHome: $("#brandHome"), categoryNav: $("#categoryNav"), todayLabel: $("#todayLabel"),
    searchInput: $("#searchInput"), clearSearchBtn: $("#clearSearchBtn"), sortSelect: $("#sortSelect"),
    categoryChips: $("#categoryChips"), inventoryBody: $("#inventoryBody"), tableWrap: $("#tableWrap"),
    emptyState: $("#emptyState"), emptyTitle: $("#emptyTitle"), emptyText: $("#emptyText"),
    emptyActionBtn: $("#emptyActionBtn"), emptyVisual: $(".empty-visual", $("#emptyState")),
    panelTitle: $("#panelTitle"), panelSubtitle: $("#panelSubtitle"), clearFiltersBtn: $("#clearFiltersBtn"),
    exportBtn: $("#exportBtn"), resetDataBtn: $("#resetDataBtn"), footerCount: $("#footerCount"),
    fruitModal: $("#fruitModal"), fruitForm: $("#fruitForm"), fruitModalTitle: $("#fruitModalTitle"),
    fruitId: $("#fruitId"), fruitName: $("#fruitName"), fruitSuggestions: $("#fruitSuggestions"),
    emojiPicker: $("#emojiPicker"), fruitCategory: $("#fruitCategory"), fruitUnit: $("#fruitUnit"),
    fruitQty: $("#fruitQty"), fruitThreshold: $("#fruitThreshold"), fruitNote: $("#fruitNote"),
    nameError: $("#nameError"), qtyError: $("#qtyError"), thresholdError: $("#thresholdError"),
    fruitSubmitBtn: $("#fruitSubmitBtn"),
    confirmModal: $("#confirmModal"), confirmVisual: $("#confirmVisual"), confirmTitle: $("#confirmTitle"),
    confirmText: $("#confirmText"), confirmCancelBtn: $("#confirmCancelBtn"), confirmOkBtn: $("#confirmOkBtn"),
    toastStack: $("#toastStack")
  };

  const state = {
    items: STORE.loadItems(),
    status: "all",
    category: "all",
    search: "",
    sort: "name-asc",
    editingId: null,
    selectedEmoji: "🍎",
    emojiTouched: false,
    justAddedId: null
  };

  let storageWarned = false;
  let fruitReturnFocus = null;
  let confirmReturnFocus = null;
  let confirmAction = null;
  let toastId = 0;

  const PANEL_TITLES = {
    all: "Fruit inventory", in: "In-stock fruit", low: "Low-stock fruit", out: "Out-of-stock fruit"
  };

  function setTodayLabel() {
    dom.todayLabel.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric"
    });
  }

  function getCounts() {
    const counts = { all: state.items.length, in: 0, low: 0, out: 0 };
    state.items.forEach((item) => { counts[statusOf(item)] += 1; });
    return counts;
  }

  function getCategoryCounts() {
    const counts = {};
    DATA.CATEGORIES.forEach((name) => { counts[name] = 0; });
    state.items.forEach((item) => {
      if (counts[item.category] === undefined) counts[item.category] = 0;
      counts[item.category] += 1;
    });
    return counts;
  }

  function hasActiveFilters() {
    return state.status !== "all" || state.category !== "all" || state.search.trim() !== "";
  }

  function clearAllFilters() {
    state.status = "all";
    state.category = "all";
    state.search = "";
  }

  function getFilteredItems() {
    const query = state.search.trim().toLowerCase();
    const filtered = state.items.filter((item) => {
      if (state.status !== "all" && statusOf(item) !== state.status) return false;
      if (state.category !== "all" && item.category !== state.category) return false;
      if (query) {
        const haystack = (item.name + " " + item.category + " " + item.note).toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    const sorters = {
      "name-asc": byName,
      "name-desc": (a, b) => byName(b, a),
      "qty-asc": (a, b) => a.qty - b.qty || byName(a, b),
      "qty-desc": (a, b) => b.qty - a.qty || byName(a, b),
      "updated-desc": (a, b) => b.updatedAt - a.updatedAt || byName(a, b)
    };
    return filtered.sort(sorters[state.sort] || byName);
  }

  function rowTemplate(item, addedId) {
    const status = statusOf(item);
    const slug = categorySlug(item.category);
    const name = escapeHtml(item.name);
    const cat = escapeHtml(item.category);
    const unit = escapeHtml(item.unit);
    const note = item.note
      ? '<span class="fruit-note" title="' + escapeHtml(item.note) + '">' + escapeHtml(item.note) + "</span>"
      : "";
    const threshold = item.threshold > 0
      ? "Alert at " + formatQty(item.threshold) + " " + unit
      : "No alert set";
    const minusDisabled = item.qty <= 0 ? " disabled" : "";

    return (
      '<tr data-id="' + escapeHtml(item.id) + '"' + (item.id === addedId ? ' class="just-added"' : "") + ">" +
        '<td class="cell-fruit">' +
          '<div class="fruit-identity">' +
            '<span class="fruit-emoji cat-' + slug + '" aria-hidden="true">' + escapeHtml(item.emoji) + "</span>" +
            '<div class="fruit-text">' +
              '<span class="fruit-name" title="' + name + '">' + name + "</span>" + note +
              '<span class="cat-pill fruit-cat-inline cat-' + slug + '"><span class="cat-dot"></span>' + cat + "</span>" +
            "</div>" +
          "</div>" +
        "</td>" +
        '<td class="cell-category"><span class="cat-pill cat-' + slug + '"><span class="cat-dot"></span>' + cat + "</span></td>" +
        '<td class="cell-qty">' +
          '<div class="qty-value">' + formatQty(item.qty) + ' <span class="qty-unit">' + unit + "</span></div>" +
          '<div class="qty-threshold">' + threshold + "</div>" +
        "</td>" +
        '<td class="cell-status"><span class="status-badge status-' + status + '">' + STATUS_LABELS[status] + "</span></td>" +
        '<td class="cell-updated"><span class="updated-time" title="' + escapeHtml(fullDate(item.updatedAt)) + '">' + escapeHtml(timeAgo(item.updatedAt)) + "</span></td>" +
        '<td class="cell-actions"><div class="row-actions">' +
          '<div class="qty-actions" role="group" aria-label="Adjust quantity for ' + name + '">' +
            '<button class="qty-btn" type="button" data-action="decrease" aria-label="Decrease ' + name + ' by 1"' + minusDisabled + '><svg><use href="#icon-minus"></use></svg></button>' +
            '<button class="qty-btn" type="button" data-action="increase" aria-label="Increase ' + name + ' by 1"><svg><use href="#icon-plus"></use></svg></button>' +
          "</div>" +
          '<button class="row-action edit" type="button" data-action="edit" aria-label="Edit ' + name + '"><svg><use href="#icon-edit"></use></svg></button>' +
          '<button class="row-action delete" type="button" data-action="delete" aria-label="Delete ' + name + '"><svg><use href="#icon-trash"></use></svg></button>' +
        "</div></td>" +
      "</tr>"
    );
  }

  function renderStats(counts) {
    const total = counts.all;
    const categoriesUsed = Object.values(getCategoryCounts()).filter((n) => n > 0).length;
    const inPct = total ? Math.round((counts.in / total) * 100) : 0;

    $$(".stat-card").forEach((card) => {
      const active = card.dataset.status === state.status;
      card.classList.toggle("is-active", active);
      card.setAttribute("aria-pressed", String(active));
    });

    $('[data-stat="all"]').textContent = total;
    $('[data-stat="in"]').textContent = counts.in;
    $('[data-stat="low"]').textContent = counts.low;
    $('[data-stat="out"]').textContent = counts.out;

    $('[data-stat-note="all"]').textContent = total
      ? "Across " + categoriesUsed + " " + pluralize(categoriesUsed, "category", "categories")
      : "Nothing tracked yet";
    $('[data-stat-note="in"]').textContent = total ? inPct + "% of all varieties" : "Healthy levels";
    $('[data-stat-note="low"]').textContent = counts.low ? "At or below threshold" : "Nothing running low";
    $('[data-stat-note="out"]').textContent = counts.out ? "Needs restocking" : "All accounted for";
  }

  function renderNav(counts, categoryCounts) {
    $$(".nav-item[data-status]").forEach((button) => {
      const active = button.dataset.status === state.status;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $('[data-count-status="all"]').textContent = counts.all;
    $('[data-count-status="in"]').textContent = counts.in;
    $('[data-count-status="low"]').textContent = counts.low;
    $('[data-count-status="out"]').textContent = counts.out;

    dom.categoryNav.innerHTML = DATA.CATEGORIES
      .filter((name) => categoryCounts[name] > 0 || state.category === name)
      .map((name) => {
        const active = state.category === name;
        return (
          '<button class="nav-item category-item' + (active ? " is-active" : "") + '" type="button" data-category="' + escapeHtml(name) + '" aria-pressed="' + active + '" title="' + (active ? "Click again to clear" : "Filter by " + escapeHtml(name)) + '">' +
            '<span class="cat-dot cat-' + categorySlug(name) + '"></span>' +
            "<span>" + escapeHtml(name) + "</span>" +
            '<span class="nav-count">' + categoryCounts[name] + "</span>" +
          "</button>"
        );
      }).join("");
  }

  function renderChips(counts, categoryCounts) {
    const allActive = state.category === "all";
    let html =
      '<button class="chip' + (allActive ? " is-active" : "") + '" type="button" data-category="all" aria-pressed="' + allActive + '">' +
        "All fruit" + '<span class="chip-count">' + counts.all + "</span>" +
      "</button>";
    DATA.CATEGORIES.forEach((name) => {
      const active = state.category === name;
      html +=
        '<button class="chip' + (active ? " is-active" : "") + '" type="button" data-category="' + escapeHtml(name) + '" aria-pressed="' + active + '">' +
          '<span class="cat-dot cat-' + categorySlug(name) + '"></span>' + escapeHtml(name) +
          '<span class="chip-count">' + (categoryCounts[name] || 0) + "</span>" +
        "</button>";
    });
    dom.categoryChips.innerHTML = html;
  }

  function emptyCopy(counts) {
    const hasSearch = state.search.trim() !== "";
    if (!state.items.length) {
      return { emoji: "🧺", title: "Your inventory is empty", text: "Add your first fruit to start tracking what's fresh and what needs restocking.", action: "Add a fruit", mode: "add" };
    }
    if (hasSearch) {
      return { emoji: "🔍", title: "No fruit matches your search", text: "Try a shorter search, or clear the filters to see everything in your inventory.", action: "Clear filters", mode: "clear" };
    }
    if (state.status === "low" && counts.low === 0) {
      return { emoji: "🌿", title: "Nothing is running low", text: "Every tracked fruit is above its alert level. Your shelves are in good shape.", action: "View all inventory", mode: "clear" };
    }
    if (state.status === "out" && counts.out === 0) {
      return { emoji: "✨", title: "Everything is in stock", text: "No fruit is out of stock right now. Keep an eye on the low-stock list instead.", action: "View all inventory", mode: "clear" };
    }
    if (state.status === "in" && counts.in === 0) {
      return { emoji: "🛒", title: "Nothing is fully stocked", text: "Every fruit is either low or out of stock. Time for a restock run.", action: "View all inventory", mode: "clear" };
    }
    if (state.category !== "all") {
      return { emoji: "🍽️", title: "No " + state.category + " fruit here yet", text: "Add a fruit in this category, or clear the filters to see the rest of your inventory.", action: "Clear filters", mode: "clear" };
    }
    return { emoji: "🧺", title: "No fruit found", text: "Nothing matches those filters. Clear them to see your full inventory again.", action: "Clear filters", mode: "clear" };
  }

  function renderEmpty(counts) {
    const copy = emptyCopy(counts);
    dom.emptyVisual.textContent = copy.emoji;
    dom.emptyTitle.textContent = copy.title;
    dom.emptyText.textContent = copy.text;
    dom.emptyActionBtn.textContent = copy.action;
    dom.emptyActionBtn.dataset.mode = copy.mode;
    dom.emptyActionBtn.className = copy.mode === "add" ? "btn btn-primary" : "btn btn-secondary";
  }

  function render() {
    const counts = getCounts();
    const categoryCounts = getCategoryCounts();
    const filtered = getFilteredItems();
    const total = state.items.length;

    renderStats(counts);
    renderNav(counts, categoryCounts);
    renderChips(counts, categoryCounts);

    if (dom.searchInput.value !== state.search) dom.searchInput.value = state.search;
    dom.clearSearchBtn.hidden = !state.search;
    dom.clearFiltersBtn.hidden = !hasActiveFilters();
    dom.sortSelect.value = state.sort;

    dom.panelTitle.textContent = PANEL_TITLES[state.status] || PANEL_TITLES.all;
    if (total === 0) dom.panelSubtitle.textContent = "No fruit tracked yet.";
    else if (filtered.length === total) dom.panelSubtitle.textContent = total + " " + pluralize(total, "item") + " tracked";
    else dom.panelSubtitle.textContent = "Showing " + filtered.length + " of " + total + " " + pluralize(total, "item");

    dom.tableWrap.hidden = filtered.length === 0;
    dom.emptyState.hidden = filtered.length > 0;
    if (filtered.length === 0) {
      state.justAddedId = null;
      dom.inventoryBody.innerHTML = "";
      renderEmpty(counts);
    } else {
      const addedId = state.justAddedId;
      state.justAddedId = null;
      dom.inventoryBody.innerHTML = filtered.map((item) => rowTemplate(item, addedId)).join("");
    }
    dom.footerCount.textContent = total + " " + pluralize(total, "item") + " tracked";
  }

  /* ---------- Static option builders ---------- */
  function renderStaticOptions() {
    dom.fruitCategory.innerHTML = DATA.CATEGORIES
      .map((name) => '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + "</option>")
      .join("");
    dom.fruitSuggestions.innerHTML = DATA.SUGGESTIONS
      .map((name) => '<option value="' + escapeHtml(name) + '"></option>')
      .join("");
    renderEmojiPicker();
  }

  function renderEmojiPicker() {
    const options = DATA.EMOJIS.slice();
    if (state.selectedEmoji && !options.some((option) => option.emoji === state.selectedEmoji)) {
      options.unshift({ emoji: state.selectedEmoji, label: "Current icon" });
    }
    dom.emojiPicker.innerHTML = options.map((option) => {
      const selected = option.emoji === state.selectedEmoji;
      const emoji = escapeHtml(option.emoji);
      return '<button class="emoji-option' + (selected ? " is-selected" : "") + '" type="button" data-emoji="' + emoji +
        '" aria-label="' + escapeHtml(option.label) + '" aria-pressed="' + selected + '" title="' + escapeHtml(option.label) + '">' + emoji + "</button>";
    }).join("");
  }

  function updateEmojiSelection() {
    $$(".emoji-option", dom.emojiPicker).forEach((button) => {
      const selected = button.dataset.emoji === state.selectedEmoji;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function selectEmoji(emoji) {
    state.selectedEmoji = emoji;
    if (!dom.emojiPicker.querySelector('.emoji-option[data-emoji="' + (window.CSS && CSS.escape ? CSS.escape(emoji) : emoji) + '"]')) {
      renderEmojiPicker();
    } else {
      updateEmojiSelection();
    }
  }

  /* ---------- Toasts ---------- */
  function removeToast(toast) {
    if (!toast || toast.classList.contains("is-leaving")) return;
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 190);
  }

  function showToast(message, options) {
    const config = options || {};
    const type = config.type || "success";
    const visible = $$(".toast:not(.is-leaving)", dom.toastStack);
    if (visible.length >= 4) removeToast(visible[0]);

    const toast = document.createElement("div");
    toast.className = "toast" + (type !== "success" ? " " + type : "");
    const iconId = type === "success" ? "icon-check" : type === "info" ? "icon-undo" : "icon-alert";
    toast.innerHTML =
      '<span class="toast-icon"><svg><use href="#' + iconId + '"></use></svg></span>' +
      '<span class="toast-message"></span>' +
      '<button class="toast-close" type="button" aria-label="Dismiss notification"><svg><use href="#icon-close"></use></svg></button>';
    $(".toast-message", toast).textContent = message;
    const closeButton = $(".toast-close", toast);
    let timer = null;

    const dismiss = () => {
      if (timer) window.clearTimeout(timer);
      removeToast(toast);
    };

    if (config.actionLabel && typeof config.onAction === "function") {
      const actionButton = document.createElement("button");
      actionButton.type = "button";
      actionButton.className = "toast-action";
      actionButton.textContent = config.actionLabel;
      actionButton.addEventListener("click", () => {
        dismiss();
        config.onAction();
      });
      toast.insertBefore(actionButton, closeButton);
    }

    closeButton.addEventListener("click", dismiss);
    dom.toastStack.appendChild(toast);
    timer = window.setTimeout(dismiss, config.duration || 3600);
    return toast;
  }

  function persist() {
    const ok = saveItems(state.items);
    if (!ok && !storageWarned) {
      storageWarned = true;
      showToast("Your browser is blocking local storage. Changes will last for this session only.", { type: "warning", duration: 6500 });
    }
    return ok;
  }

  /* ---------- Sidebar (mobile / tablet) ---------- */
  const mobileQuery = window.matchMedia("(max-width: 1120px)");

  function openSidebar() {
    dom.sidebar.classList.add("is-open");
    dom.sidebarBackdrop.classList.add("is-visible");
    dom.menuBtn.setAttribute("aria-expanded", "true");
    dom.menuBtn.setAttribute("aria-label", "Close navigation");
    document.body.classList.add("nav-open");
  }

  function closeSidebar() {
    dom.sidebar.classList.remove("is-open");
    dom.sidebarBackdrop.classList.remove("is-visible");
    dom.menuBtn.setAttribute("aria-expanded", "false");
    dom.menuBtn.setAttribute("aria-label", "Open navigation");
    document.body.classList.remove("nav-open");
  }

  function toggleSidebar() {
    if (dom.sidebar.classList.contains("is-open")) closeSidebar();
    else openSidebar();
  }

  function afterFilterChange() {
    render();
    if (mobileQuery.matches) closeSidebar();
  }

  /* ---------- Quantity & export ---------- */
  function adjustQuantity(id, delta) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) return;
    const oldStatus = statusOf(item);
    const nextQty = Math.max(0, roundQty(item.qty + delta));
    if (nextQty === item.qty) return;

    item.qty = nextQty;
    item.updatedAt = Date.now();
    persist();
    render();

    const newStatus = statusOf(item);
    if (newStatus === "out") {
      showToast(item.emoji + " " + item.name + " is out of stock.", { type: "danger", duration: 4500 });
    } else if (oldStatus === "in" && newStatus === "low") {
      showToast(item.emoji + " " + item.name + " is running low — " + formatQty(nextQty) + " " + item.unit + " left.", { type: "warning", duration: 4500 });
    } else if (oldStatus !== "in" && newStatus === "in") {
      showToast(item.emoji + " " + item.name + " is back in stock.", { type: "success" });
    }
  }

  function exportCsv() {
    if (!state.items.length) {
      showToast("Nothing to export yet — add a fruit first.", { type: "warning" });
      return;
    }
    const ordered = state.items.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    const blob = new Blob([buildCsv(ordered)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const link = document.createElement("a");
    link.href = url;
    link.download = "fruitful-inventory-" + now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast("Exported " + ordered.length + " " + pluralize(ordered.length, "fruit") + " to CSV.", { type: "success" });
  }

  /* ---------- Fruit form modal ---------- */
  function clearFieldError(input) {
    const field = input.closest(".field");
    if (!field) return;
    field.classList.remove("has-error");
    const error = $(".field-error", field);
    if (error) error.textContent = "";
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }

  function setFieldError(input, errorElement, message) {
    const field = input.closest(".field");
    if (field) field.classList.add("has-error");
    errorElement.textContent = message;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", errorElement.id);
  }

  function updateModalBodyLock() {
    document.body.classList.toggle("modal-open", !dom.fruitModal.hidden || !dom.confirmModal.hidden);
  }

  function openFruitModal(item) {
    fruitReturnFocus = document.activeElement;
    dom.fruitForm.reset();
    [dom.fruitName, dom.fruitQty, dom.fruitThreshold].forEach(clearFieldError);

    state.editingId = item ? item.id : null;
    dom.fruitId.value = item ? item.id : "";
    dom.fruitModalTitle.textContent = item ? "Edit fruit" : "Add a fruit";
    dom.fruitSubmitBtn.textContent = item ? "Save changes" : "Add to inventory";
    dom.fruitUnit.value = item ? item.unit : "pcs";

    if (item) {
      dom.fruitName.value = item.name;
      dom.fruitCategory.value = DATA.CATEGORIES.includes(item.category) ? item.category : "Other";
      dom.fruitQty.value = String(item.qty);
      dom.fruitThreshold.value = String(item.threshold);
      dom.fruitNote.value = item.note;
      state.selectedEmoji = item.emoji;
      state.emojiTouched = true;
    } else {
      dom.fruitCategory.value = "Orchard";
      dom.fruitQty.value = "";
      dom.fruitThreshold.value = "5";
      dom.fruitNote.value = "";
      state.selectedEmoji = "🍎";
      state.emojiTouched = false;
    }

    renderEmojiPicker();
    dom.fruitModal.hidden = false;
    updateModalBodyLock();
    window.requestAnimationFrame(() => {
      dom.fruitName.focus();
      if (item) dom.fruitName.select();
    });
  }

  function closeFruitModal(restoreFocus) {
    if (dom.fruitModal.hidden) return;
    dom.fruitModal.hidden = true;
    state.editingId = null;
    updateModalBodyLock();
    const target = fruitReturnFocus;
    fruitReturnFocus = null;
    if (restoreFocus !== false && target && document.contains(target)) {
      window.setTimeout(() => target.focus(), 0);
    }
  }

  function detectFruitHint(name) {
    for (const hint of DATA.FRUIT_HINTS) {
      if (hint.match.test(name)) return hint;
    }
    return null;
  }

  function validateFruitForm() {
    let firstInvalid = null;
    [dom.fruitName, dom.fruitQty, dom.fruitThreshold].forEach(clearFieldError);

    const name = dom.fruitName.value.trim();
    if (!name) {
      setFieldError(dom.fruitName, dom.nameError, "Give this fruit a name.");
      firstInvalid = firstInvalid || dom.fruitName;
    } else if (name.length > 40) {
      setFieldError(dom.fruitName, dom.nameError, "Keep the name to 40 characters or fewer.");
      firstInvalid = firstInvalid || dom.fruitName;
    } else {
      const duplicate = state.items.some((item) =>
        item.id !== state.editingId && item.name.toLowerCase() === name.toLowerCase()
      );
      if (duplicate) {
        setFieldError(dom.fruitName, dom.nameError, "A fruit with this name is already in your inventory.");
        firstInvalid = firstInvalid || dom.fruitName;
      }
    }

    const qtyText = dom.fruitQty.value.trim();
    const thresholdText = dom.fruitThreshold.value.trim();
    const qty = Number(qtyText);
    const threshold = Number(thresholdText);

    if (qtyText === "" || !Number.isFinite(qty) || qty < 0) {
      setFieldError(dom.fruitQty, dom.qtyError, "Enter a quantity of 0 or more.");
      firstInvalid = firstInvalid || dom.fruitQty;
    } else if (qty > 99999) {
      setFieldError(dom.fruitQty, dom.qtyError, "Quantity must be 99,999 or less.");
      firstInvalid = firstInvalid || dom.fruitQty;
    }

    if (thresholdText === "" || !Number.isFinite(threshold) || threshold < 0) {
      setFieldError(dom.fruitThreshold, dom.thresholdError, "Enter an alert level of 0 or more.");
      firstInvalid = firstInvalid || dom.fruitThreshold;
    } else if (threshold > 99999) {
      setFieldError(dom.fruitThreshold, dom.thresholdError, "Alert level must be 99,999 or less.");
      firstInvalid = firstInvalid || dom.fruitThreshold;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return null;
    }

    return {
      name,
      emoji: state.selectedEmoji,
      category: dom.fruitCategory.value,
      qty: roundQty(qty),
      unit: dom.fruitUnit.value,
      threshold: roundQty(threshold),
      note: dom.fruitNote.value.trim().slice(0, 80)
    };
  }

  function submitFruitForm(event) {
    event.preventDefault();
    const data = validateFruitForm();
    if (!data) return;
    const now = Date.now();

    if (state.editingId) {
      const index = state.items.findIndex((item) => item.id === state.editingId);
      if (index === -1) {
        closeFruitModal();
        return;
      }
      state.items[index] = Object.assign({}, state.items[index], data, { updatedAt: now });
      persist();
      closeFruitModal();
      render();
      showToast(data.emoji + " " + data.name + " updated.", { type: "success" });
      return;
    }

    const item = Object.assign({ id: uid(), createdAt: now, updatedAt: now }, data);
    state.items.unshift(item);
    state.justAddedId = item.id;
    clearAllFilters();
    persist();
    closeFruitModal();
    render();
    showToast(item.emoji + " " + item.name + " added to inventory.", { type: "success" });
  }

  /* ---------- Confirm dialog, delete & reset ---------- */
  function openConfirm(config) {
    confirmReturnFocus = document.activeElement;
    confirmAction = typeof config.onConfirm === "function" ? config.onConfirm : null;
    dom.confirmVisual.textContent = config.emoji || "🍎";
    dom.confirmTitle.textContent = config.title || "Are you sure?";
    dom.confirmText.textContent = config.text || "";
    dom.confirmOkBtn.textContent = config.okLabel || "Confirm";
    dom.confirmModal.hidden = false;
    updateModalBodyLock();
    window.requestAnimationFrame(() => dom.confirmCancelBtn.focus());
  }

  function closeConfirm(restoreFocus) {
    if (dom.confirmModal.hidden) return;
    dom.confirmModal.hidden = true;
    confirmAction = null;
    updateModalBodyLock();
    const target = confirmReturnFocus;
    confirmReturnFocus = null;
    if (restoreFocus !== false && target && document.contains(target)) {
      window.setTimeout(() => target.focus(), 0);
    }
  }

  function confirmAccept() {
    const action = confirmAction;
    closeConfirm(false);
    if (action) action();
  }

  function requestDelete(item) {
    openConfirm({
      emoji: item.emoji,
      title: "Remove " + item.name + "?",
      text: "This removes the fruit from your inventory. You can undo right after if you change your mind.",
      okLabel: "Remove fruit",
      onConfirm: () => {
        const index = state.items.findIndex((entry) => entry.id === item.id);
        if (index === -1) return;
        state.items.splice(index, 1);
        persist();
        render();
        showToast(item.emoji + " " + item.name + " removed.", {
          type: "info",
          actionLabel: "Undo",
          duration: 7000,
          onAction: () => {
            if (state.items.some((entry) => entry.id === item.id)) return;
            state.items.splice(Math.min(index, state.items.length), 0, item);
            persist();
            render();
            showToast(item.emoji + " " + item.name + " restored.", { type: "success" });
          }
        });
      }
    });
  }

  function requestReset() {
    closeSidebar();
    openConfirm({
      emoji: "🧺",
      title: "Reset sample data?",
      text: "This replaces your current inventory with the original sample fruits. This one can't be undone.",
      okLabel: "Reset data",
      onConfirm: () => {
        state.items = DATA.seedItems().map(STORE.normalizeItem).filter(Boolean);
        clearAllFilters();
        persist();
        render();
        showToast("Sample inventory restored.", { type: "success" });
        const addButton = $(".header-actions [data-open-add]");
        if (addButton) addButton.focus();
      }
    });
  }

  /* ---------- Event wiring ---------- */
  function refocusAfterAdjust(id, action) {
    const row = $$("tr[data-id]", dom.inventoryBody).find((tr) => tr.dataset.id === id);
    if (!row) return;
    const button = row.querySelector('[data-action="' + action + '"]');
    if (button && !button.disabled) button.focus({ preventScroll: true });
  }

  function activeDialog() {
    if (!dom.confirmModal.hidden) return dom.confirmModal;
    if (!dom.fruitModal.hidden) return dom.fruitModal;
    return null;
  }

  function bindEvents() {
    /* Sidebar & filters */
    dom.menuBtn.addEventListener("click", toggleSidebar);
    dom.sidebarBackdrop.addEventListener("click", closeSidebar);
    dom.brandHome.addEventListener("click", (event) => {
      event.preventDefault();
      clearAllFilters();
      render();
      closeSidebar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $$(".nav-item[data-status]").forEach((button) => {
      button.addEventListener("click", () => {
        state.status = button.dataset.status;
        afterFilterChange();
      });
    });
    $$(".stat-card").forEach((button) => {
      button.addEventListener("click", () => {
        state.status = button.dataset.status;
        render();
      });
    });
    dom.categoryNav.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.dataset.category;
      state.category = state.category === category ? "all" : category;
      afterFilterChange();
      if (!mobileQuery.matches) {
        const replacement = $$(".category-item", dom.categoryNav).find((item) => item.dataset.category === category);
        if (replacement) replacement.focus({ preventScroll: true });
      }
    });
    dom.categoryChips.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.dataset.category;
      state.category = category === "all" || state.category === category ? "all" : category;
      render();
      const replacement = $$(".chip", dom.categoryChips).find((chip) => chip.dataset.category === category);
      if (replacement) replacement.focus({ preventScroll: true });
    });

    dom.searchInput.addEventListener("input", () => {
      state.search = dom.searchInput.value;
      render();
    });
    dom.searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dom.searchInput.value) {
        event.preventDefault();
        state.search = "";
        dom.searchInput.value = "";
        render();
      }
    });
    dom.clearSearchBtn.addEventListener("click", () => {
      state.search = "";
      dom.searchInput.value = "";
      render();
      dom.searchInput.focus();
    });
    dom.sortSelect.addEventListener("change", () => {
      state.sort = dom.sortSelect.value;
      render();
    });
    dom.clearFiltersBtn.addEventListener("click", () => {
      clearAllFilters();
      render();
    });
    dom.emptyActionBtn.addEventListener("click", () => {
      if (dom.emptyActionBtn.dataset.mode === "add") {
        openFruitModal();
      } else {
        clearAllFilters();
        render();
      }
    });

    /* Header actions */
    dom.exportBtn.addEventListener("click", exportCsv);
    dom.resetDataBtn.addEventListener("click", requestReset);
    $$("[data-open-add]").forEach((button) => {
      button.addEventListener("click", () => openFruitModal());
    });

    /* Fruit modal */
    dom.fruitForm.addEventListener("submit", submitFruitForm);
    $$("[data-close-fruit]").forEach((button) => {
      button.addEventListener("click", () => closeFruitModal());
    });
    dom.fruitModal.addEventListener("mousedown", (event) => {
      if (event.target === dom.fruitModal) closeFruitModal();
    });
    dom.emojiPicker.addEventListener("click", (event) => {
      const button = event.target.closest(".emoji-option");
      if (!button) return;
      state.emojiTouched = true;
      selectEmoji(button.dataset.emoji);
    });
    dom.fruitName.addEventListener("input", () => {
      clearFieldError(dom.fruitName);
      if (state.editingId) return;
      const hint = detectFruitHint(dom.fruitName.value);
      if (!hint) return;
      if (hint.category) dom.fruitCategory.value = hint.category;
      if (hint.emoji && !state.emojiTouched) selectEmoji(hint.emoji);
    });
    dom.fruitQty.addEventListener("input", () => clearFieldError(dom.fruitQty));
    dom.fruitThreshold.addEventListener("input", () => clearFieldError(dom.fruitThreshold));

    /* Confirm modal */
    dom.confirmCancelBtn.addEventListener("click", () => closeConfirm());
    dom.confirmOkBtn.addEventListener("click", confirmAccept);
    dom.confirmModal.addEventListener("mousedown", (event) => {
      if (event.target === dom.confirmModal) closeConfirm();
    });

    /* Table actions */
    dom.inventoryBody.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      const row = button.closest("tr[data-id]");
      if (!row) return;
      const item = state.items.find((entry) => entry.id === row.dataset.id);
      if (!item) return;
      const action = button.dataset.action;
      if (action === "increase" || action === "decrease") {
        adjustQuantity(item.id, action === "increase" ? 1 : -1);
        refocusAfterAdjust(item.id, action);
      } else if (action === "edit") {
        openFruitModal(item);
      } else if (action === "delete") {
        requestDelete(item);
      }
    });

    /* Keyboard: Escape closes the top layer, Tab stays inside an open dialog */
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!dom.confirmModal.hidden) closeConfirm();
        else if (!dom.fruitModal.hidden) closeFruitModal();
        else if (dom.sidebar.classList.contains("is-open")) closeSidebar();
        else return;
        event.preventDefault();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = activeDialog();
      if (!dialog) return;
      const focusable = $$('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = dialog.contains(document.activeElement);
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (!mobileQuery.matches && dom.sidebar.classList.contains("is-open")) closeSidebar();
    });
  }

  function init() {
    setTodayLabel();
    renderStaticOptions();
    bindEvents();
    render();

    if (!saveItems(state.items) && !storageWarned) {
      storageWarned = true;
      window.setTimeout(() => {
        showToast("Your browser is blocking local storage. Changes will last for this session only.", { type: "warning", duration: 6500 });
      }, 700);
    }
  }

  init();
})();
