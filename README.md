# Fruitful — Fruit Inventory

A small, fresh-looking inventory tracker for fruit stock. No frameworks, no build step, no account needed — just open it in a browser.

## Open the app

**Easiest:** double-click `start.bat`, or open `index.html` directly in your browser.

**Or serve it locally** (recommended if your browser limits local files):

```powershell
cd C:\Users\RISHAV\fruit-inventory
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## What it does

- **Live overview** — total varieties plus in-stock, low-stock, and out-of-stock counts. Click any stat card to filter by that status.
- **Add, edit & remove fruit** — name, emoji icon, category, quantity, unit, low-stock alert level, and an optional note.
- **Smart fruit hints** — start typing a fruit name (e.g. "Pineapple", "Grapefruit") and the matching icon and category are picked for you.
- **Quick quantity controls** — use the − / + buttons in each row. Going low or out of stock triggers a helpful notice; restocking back to healthy does too.
- **Search, filter & sort** — search names, categories, and notes; filter by stock status, sidebar category, or category chips; sort by name, quantity, or recently updated.
- **Undo a delete** — removing a fruit shows a confirmation, then an Undo option in the toast.
- **Export CSV** — downloads the full inventory as a spreadsheet-friendly CSV file (opens in Excel, Google Sheets, etc.).
- **Reset sample data** — restores the original 15 sample fruits at any time.
- **Responsive** — works on desktop, tablet, and phone. The sidebar becomes a slide-out drawer on smaller screens.
- **Accessible details** — keyboard-friendly dialogs with focus trapping, Escape to close, labelled icon buttons, and inline form validation.

## Where is my data stored?

Everything is saved in this browser's `localStorage` under the key `fruitful.inventory.v1`. That means:

- Your inventory persists across refreshes and browser restarts on this device.
- It is not synced between browsers, devices, or profiles.
- Use **Export CSV** for a portable backup.
- If the browser blocks local storage, the app still works for the current session and shows a warning.

## Project structure

```
fruit-inventory/
├─ index.html          # page markup, inline SVG icon sprite, dialogs
├─ start.bat           # double-click launcher for Windows
├─ css/
│  ├─ base.css         # design tokens, layout, sidebar, header, stat cards
│  └─ components.css   # inventory table/cards, toolbar, modals, toasts, responsiveness
└─ js/
   ├─ data.js          # categories, emoji list, fruit hints, seed inventory
   ├─ store.js         # localStorage, validation/normalization, formatting, CSV builder
   └─ app.js           # state, rendering, filters, dialogs, events
```

## Notes

- Fonts are loaded from Google Fonts (Fraunces + DM Sans). Offline, the app falls back to Georgia and the system sans-serif — everything still works.
- CSV export neutralizes cells that begin with spreadsheet formula characters (`=`, `+`, `-`, `@`).
- Built with plain HTML, CSS, and JavaScript.
