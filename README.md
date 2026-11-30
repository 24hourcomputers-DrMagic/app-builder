# App Builder (demo mode)

Answer the questions, get a **working demo app**. App Builder is a static, no-backend web app that turns a short questionnaire into a real, runnable single-page app you can click through, export, and hand to a developer.

**Live:** https://24hourcomputers-drmagic.github.io/app-builder/

## What it does

- **Opening question:** "What type of app do you want to build?" with 14 categories: Games, Casino, Entertainment, Health and Wellness, Education, Productivity, Social, Finance, Travel, Food and Drink, Fitness, Shopping, Kids, Utilities.
- **Nine-step wizard:** App type, Basics, Audience, Features, Platform, Branding, Backend, Launch, Checkout. Progress bar, clickable steps, autosave, smooth transitions, and a live phone preview that updates as you type.
- **Pricing (demo, no payment taken):** 7-day free build trial, then $9.99 CAD/month. Due today $0 CAD.
- **Real generated apps,** one template per category, each with working screens and realistic sample data saved in localStorage:
  - Games: a playable snake game with levels, speed modes, keyboard/swipe/d-pad, leaderboard
  - Casino: slots and roulette with play-money credits only, daily bonus, history
  - Entertainment: a media catalog with filters, ratings and a watchlist
  - Health: habits with streaks, water tracking and a mood log
  - Education: quizzes, flashcards and results, with your own questions
  - Productivity: tasks (priorities, projects, due dates) and notes
  - Social: a feed with posts, photos, likes, comments and follows
  - Finance: balance, monthly budgets and transactions
  - Travel: trips, a day-by-day itinerary and packing lists
  - Food: menu, cart (fees, tax, pickup/delivery) and live order status
  - Fitness: routines, live set logging, history, volume chart and PRs
  - Shopping: catalog, sorting, wishlist, cart, checkout and orders
  - Kids: memory match, a counting game and stickers (kid-safe)
  - Utilities: unit converter, tip and split, timer and stopwatch, dice
- **Each chosen feature becomes a working screen:** profiles, notifications (in-app plus Web Notifications), chat (demo replies), payments (test mode), global search, map with places and geolocation, photo/video gallery, calendar booking, analytics dashboard, admin data editor, sharing and offline status. Sign-in (demo only, no credentials), premium/paywall, ads placement, settings and light/dark mode depend on your answers.
- **Preview:** phone, tablet and desktop frames, plus full screen in its own tab (`run.html?id=…`).
- **Reuse loop:** a "My apps" dashboard with search, filter and sort. Reopen any app, edit its answers and regenerate, duplicate it, save answer sets as templates, use **Instant demo** to build any category's example in one click, and export or import projects and full backups as JSON.
- **Exports per app:** a standalone `.html` file, a PWA `.zip` (manifest, icons, offline service worker, README), a markdown **build spec** (screens, data model, suggested stack, compliance notes, next steps and a prompt for an AI coding agent) and a project `.json`.

## Run locally

No build step. Serve the folder with any static server:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Test

```sh
pip install playwright && python3 -m playwright install chromium
python3 tools/test_e2e.py http://localhost:8000/
```

The end-to-end test builds all 14 categories, clicks through every screen and action, checks for runtime errors, exports every format (and validates the zip), runs the exported HTML standalone, walks the wizard by hand, and checks mobile layout and dark mode.

## Structure

- `index.html`, `css/builder.css`, `js/app.js`: the builder UI
- `js/data.js`: categories, questions, pricing, example answers
- `js/store.js`: projects, templates and backups in localStorage
- `js/generator.js`: generates apps, specs and zips (all client side)
- `runtime/`: the code embedded in every generated app (core shell, category templates, feature screens and styles)
- `run.html`: opens a generated app full screen
- `sw.js`, `manifest.webmanifest`: the builder is installable and works offline

Privacy: everything stays in the browser. There is no server, no tracking, no payment processing and no card collection.

Icons: [Lucide](https://lucide.dev) (ISC).
