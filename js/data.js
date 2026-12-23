/* Fruitful — fruit metadata and starter inventory */
(function () {
  "use strict";

  const CATEGORY_META = [
    { name: "Orchard", slug: "orchard" },
    { name: "Citrus", slug: "citrus" },
    { name: "Berries", slug: "berries" },
    { name: "Tropical", slug: "tropical" },
    { name: "Melons", slug: "melons" },
    { name: "Stone fruit", slug: "stone" },
    { name: "Other", slug: "other" }
  ];

  const EMOJIS = [
    { emoji: "🍎", label: "Apple" },
    { emoji: "🍏", label: "Green apple" },
    { emoji: "🍐", label: "Pear" },
    { emoji: "🍊", label: "Orange" },
    { emoji: "🍋", label: "Lemon" },
    { emoji: "🍌", label: "Banana" },
    { emoji: "🍉", label: "Watermelon" },
    { emoji: "🍇", label: "Grapes" },
    { emoji: "🍓", label: "Strawberry" },
    { emoji: "🫐", label: "Blueberries" },
    { emoji: "🍈", label: "Melon" },
    { emoji: "🍒", label: "Cherries" },
    { emoji: "🍑", label: "Peach" },
    { emoji: "🥭", label: "Mango" },
    { emoji: "🍍", label: "Pineapple" },
    { emoji: "🥥", label: "Coconut" },
    { emoji: "🥝", label: "Kiwi" },
    { emoji: "🍅", label: "Tomato" },
    { emoji: "🥑", label: "Avocado" }
  ];

  const SUGGESTIONS = [
    "Apples", "Bananas", "Strawberries", "Avocados", "Oranges", "Blueberries",
    "Mangoes", "Grapes", "Watermelon", "Honeydew melon", "Peaches", "Kiwi",
    "Lemons", "Pineapple", "Pears", "Cherries", "Plums", "Raspberries",
    "Blackberries", "Pomegranate", "Grapefruit", "Cantaloupe", "Papaya",
    "Coconut", "Dragon fruit", "Lychee", "Figs"
  ];

  const FRUIT_HINTS = [
    { match: /pineapple|ananas/i, emoji: "🍍", category: "Tropical" },
    { match: /green apple|granny smith/i, emoji: "🍏", category: "Orchard" },
    { match: /apple|honeycrisp|gala|fuji|pink lady/i, emoji: "🍎", category: "Orchard" },
    { match: /pear|bartlett|bosc|anjou/i, emoji: "🍐", category: "Orchard" },
    { match: /banana|plantain/i, emoji: "🍌", category: "Tropical" },
    { match: /strawberr/i, emoji: "🍓", category: "Berries" },
    { match: /blueberr/i, emoji: "🫐", category: "Berries" },
    { match: /raspberr|blackberr|berry|berries|currant/i, emoji: "🫐", category: "Berries" },
    { match: /avocado/i, emoji: "🥑", category: "Tropical" },
    { match: /grapefruit|pomelo|orange|tangerine|mandarin|clementine|kumquat/i, emoji: "🍊", category: "Citrus" },
    { match: /lemon|lime|citron/i, emoji: "🍋", category: "Citrus" },
    { match: /mango/i, emoji: "🥭", category: "Tropical" },
    { match: /grape(?!fruit)/i, emoji: "🍇", category: "Other" },
    { match: /watermelon/i, emoji: "🍉", category: "Melons" },
    { match: /melon|cantaloupe|honeydew|rockmelon/i, emoji: "🍈", category: "Melons" },
    { match: /peach|nectarine/i, emoji: "🍑", category: "Stone fruit" },
    { match: /cherr/i, emoji: "🍒", category: "Stone fruit" },
    { match: /plum|apricot|prune/i, emoji: "🍑", category: "Stone fruit" },
    { match: /kiwi/i, emoji: "🥝", category: "Tropical" },
    { match: /coconut/i, emoji: "🥥", category: "Tropical" },
    { match: /tomato/i, emoji: "🍅", category: "Other" },
    { match: /papaya|dragon ?fruit|passion ?fruit|lychee|guava|star ?fruit/i, category: "Tropical" },
    { match: /pomegranate|fig|date|persimmon/i, category: "Other" }
  ];

  const NOW = Date.now();
  const minutesAgo = (minutes) => NOW - minutes * 60 * 1000;

  const SEED_ITEMS = [
    { id: "seed-apples", name: "Honeycrisp Apples", emoji: "🍎", category: "Orchard", qty: 48, unit: "pcs", threshold: 12, note: "Crisp & sweet", updatedAt: minutesAgo(22) },
    { id: "seed-bananas", name: "Cavendish Bananas", emoji: "🍌", category: "Tropical", qty: 8, unit: "bunches", threshold: 10, note: "Ripe and ready", updatedAt: minutesAgo(64) },
    { id: "seed-strawberries", name: "Strawberries", emoji: "🍓", category: "Berries", qty: 4, unit: "boxes", threshold: 5, note: "Local farm pick", updatedAt: minutesAgo(35) },
    { id: "seed-avocados", name: "Hass Avocados", emoji: "🥑", category: "Tropical", qty: 0, unit: "pcs", threshold: 8, note: "Restock for the weekend", updatedAt: minutesAgo(300) },
    { id: "seed-oranges", name: "Navel Oranges", emoji: "🍊", category: "Citrus", qty: 36, unit: "pcs", threshold: 12, note: "Juicing favorite", updatedAt: minutesAgo(180) },
    { id: "seed-blueberries", name: "Blueberries", emoji: "🫐", category: "Berries", qty: 14, unit: "packs", threshold: 6, note: "Sweet & plump", updatedAt: minutesAgo(70) },
    { id: "seed-mangoes", name: "Alphonso Mangoes", emoji: "🥭", category: "Tropical", qty: 18, unit: "pcs", threshold: 8, note: "Seasonal special", updatedAt: minutesAgo(360) },
    { id: "seed-grapes", name: "Green Grapes", emoji: "🍇", category: "Other", qty: 9.5, unit: "kg", threshold: 3, note: "Seedless, crisp", updatedAt: minutesAgo(120) },
    { id: "seed-watermelon", name: "Seedless Watermelon", emoji: "🍉", category: "Melons", qty: 6, unit: "pcs", threshold: 4, note: "Whole & chilled", updatedAt: minutesAgo(1560) },
    { id: "seed-honeydew", name: "Honeydew Melon", emoji: "🍈", category: "Melons", qty: 5, unit: "pcs", threshold: 3, note: "Ready to slice", updatedAt: minutesAgo(480) },
    { id: "seed-peaches", name: "Freestone Peaches", emoji: "🍑", category: "Stone fruit", qty: 20, unit: "pcs", threshold: 8, note: "Local orchard", updatedAt: minutesAgo(240) },
    { id: "seed-kiwi", name: "Green Kiwi", emoji: "🥝", category: "Tropical", qty: 30, unit: "pcs", threshold: 10, note: "Ready to eat", updatedAt: minutesAgo(1800) },
    { id: "seed-lemons", name: "Eureka Lemons", emoji: "🍋", category: "Citrus", qty: 24, unit: "pcs", threshold: 8, note: "Drinks & dressings", updatedAt: minutesAgo(2880) },
    { id: "seed-pineapple", name: "Golden Pineapple", emoji: "🍍", category: "Tropical", qty: 5, unit: "pcs", threshold: 4, note: "Fragrant & ripe", updatedAt: minutesAgo(45) },
    { id: "seed-pears", name: "Bartlett Pears", emoji: "🍐", category: "Orchard", qty: 16, unit: "pcs", threshold: 6, note: "Soft & sweet", updatedAt: minutesAgo(4320) }
  ].map((item) => ({ ...item, createdAt: item.updatedAt }));

  window.FRUIT_DATA = {
    CATEGORY_META,
    CATEGORIES: CATEGORY_META.map((category) => category.name),
    EMOJIS,
    SUGGESTIONS,
    FRUIT_HINTS,
    seedItems: () => SEED_ITEMS.map((item) => ({ ...item }))
  };
})();
