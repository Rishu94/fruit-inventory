/* Fruitful — persistence, formatting and small helpers */
(function () {
  "use strict";

  const DATA = window.FRUIT_DATA;
  const STORAGE_KEY = "fruitful.inventory.v1";
  const CATEGORIES = DATA.CATEGORIES;
  const UNITS = ["pcs", "kg", "g", "lb", "boxes", "bunches", "packs"];
  const STATUS_LABELS = { in: "In stock", low: "Low stock", out: "Out of stock" };

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "f-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function roundQty(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, roundQty(number)));
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = String(raw.name || "").trim().slice(0, 40);
    if (!name) return null;

    const category = CATEGORIES.includes(raw.category) ? raw.category : "Other";
    const unit = UNITS.includes(raw.unit) ? raw.unit : "pcs";
    const emojiText = typeof raw.emoji === "string" ? Array.from(raw.emoji.trim()).slice(0, 4).join("") : "";
    const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now();
    const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : updatedAt;
    const safeId = typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(raw.id) ? raw.id : uid();

    return {
      id: safeId,
      name,
      emoji: emojiText || "🍎",
      category,
      qty: clampNumber(raw.qty, 0, 99999, 0),
      unit,
      threshold: clampNumber(raw.threshold, 0, 99999, 0),
      note: String(raw.note || "").trim().slice(0, 80),
      updatedAt,
      createdAt
    };
  }

  function statusOf(item) {
    if (Number(item.qty) <= 0) return "out";
    if (Number(item.qty) <= Number(item.threshold)) return "low";
    return "in";
  }

  function categorySlug(name) {
    const match = DATA.CATEGORY_META.find((category) => category.name === name);
    return match ? match.slug : "other";
  }

  function loadItems() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const seeded = DATA.seedItems().map(normalizeItem).filter(Boolean);
        saveItems(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Invalid inventory data");
      const items = parsed.map(normalizeItem).filter(Boolean);
      const seen = new Set();
      items.forEach((item) => {
        if (seen.has(item.id)) item.id = uid();
        seen.add(item.id);
      });
      return items;
    } catch (error) {
      return DATA.seedItems().map(normalizeItem).filter(Boolean);
    }
  }

  function saveItems(items) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (error) {
      return false;
    }
  }

  function formatQty(value) {
    const number = roundQty(Number(value) || 0);
    return number.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function pluralize(count, singular, plural) {
    return count === 1 ? singular : (plural || singular + "s");
  }

  function timeAgo(timestamp, now) {
    const current = now || Date.now();
    const diff = Math.max(0, current - Number(timestamp));
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes === 1) return "1 min ago";
    if (minutes < 60) return minutes + " min ago";
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + "h ago";
    const days = Math.floor(hours / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return days + "d ago";
    const date = new Date(timestamp);
    const sameYear = date.getFullYear() === new Date(current).getFullYear();
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: sameYear ? undefined : "numeric"
    });
  }

  function fullDate(timestamp) {
    return new Date(timestamp).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function csvCell(value) {
    let text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    if (/[",\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function buildCsv(items) {
    const header = [
      "Fruit", "Icon", "Category", "Quantity", "Unit", "Low-stock threshold",
      "Stock status", "Last updated", "Note"
    ];
    const rows = items.map((item) => [
      item.name,
      item.emoji,
      item.category,
      formatQty(item.qty),
      item.unit,
      formatQty(item.threshold),
      STATUS_LABELS[statusOf(item)],
      new Date(item.updatedAt).toISOString(),
      item.note
    ]);
    return "\uFEFF" + [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n") + "\r\n";
  }

  window.FRUIT_STORE = {
    STORAGE_KEY,
    UNITS,
    STATUS_LABELS,
    uid,
    roundQty,
    clampNumber,
    normalizeItem,
    statusOf,
    categorySlug,
    loadItems,
    saveItems,
    formatQty,
    pluralize,
    timeAgo,
    fullDate,
    escapeHtml,
    buildCsv
  };
})();
