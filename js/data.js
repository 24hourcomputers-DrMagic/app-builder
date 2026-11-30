/* App Builder: static data (categories, questions, pricing, starter answers) */
(function () {
  var PRICING = {
    currency: "CAD",
    trialDays: 7,
    trialLabel: "7-day free build trial",
    trialCovers: "Build and preview your app free for 7 days",
    dueToday: "$0 CAD",
    monthly: 9.99,
    monthlyLabel: "$9.99 CAD/mo",
    monthlyWhen: "After your 7-day free trial",
    badge: "7 days free · then $9.99 CAD/mo",
    cta: "Start 7-day free trial",
    note: "Demo mode: no payment is taken and no card details are collected."
  };

  var CATEGORIES = [
    { id: "games", name: "Games", icon: "gamepad-2", blurb: "Playable arcade game with high scores", color: "#7C3AED" },
    { id: "casino", name: "Casino", icon: "dice-5", blurb: "Play-money slots and roulette", color: "#B7791F" },
    { id: "entertainment", name: "Entertainment", icon: "clapperboard", blurb: "Media catalog with watchlist", color: "#E8604C" },
    { id: "health", name: "Health and Wellness", icon: "heart-pulse", blurb: "Habits, water and mood tracking", color: "#0F9D8F" },
    { id: "education", name: "Education", icon: "graduation-cap", blurb: "Quizzes and flashcards", color: "#4F46E5" },
    { id: "productivity", name: "Productivity", icon: "square-check", blurb: "Tasks, projects and notes", color: "#334155" },
    { id: "social", name: "Social", icon: "users", blurb: "Feed, posts, likes and comments", color: "#2563EB" },
    { id: "finance", name: "Finance", icon: "wallet", blurb: "Budget and spending tracker", color: "#15803D" },
    { id: "travel", name: "Travel", icon: "plane", blurb: "Trip itineraries and packing lists", color: "#0284C7" },
    { id: "food", name: "Food and Drink", icon: "utensils", blurb: "Menu, cart and ordering", color: "#C2410C" },
    { id: "fitness", name: "Fitness", icon: "dumbbell", blurb: "Workout logging and progress", color: "#DC2626" },
    { id: "shopping", name: "Shopping", icon: "shopping-bag", blurb: "Product catalog, wishlist and cart", color: "#BE185D" },
    { id: "kids", name: "Kids", icon: "baby", blurb: "Kid-safe memory and counting games", color: "#F59E0B" },
    { id: "utilities", name: "Utilities", icon: "wrench", blurb: "Converter, tip split, timer, dice", color: "#0A0A0B" }
  ];

  var FEATURES = [
    { id: "profiles", name: "User profiles", icon: "user" },
    { id: "notifications", name: "Push notifications", icon: "bell" },
    { id: "chat", name: "In-app chat", icon: "message-circle" },
    { id: "payments", name: "Payments and checkout", icon: "credit-card" },
    { id: "search", name: "Search", icon: "search" },
    { id: "maps", name: "Maps and location", icon: "map-pin" },
    { id: "media", name: "Photo or video upload", icon: "camera" },
    { id: "booking", name: "Calendar and booking", icon: "calendar" },
    { id: "analytics", name: "Analytics dashboard", icon: "chart-column" },
    { id: "admin", name: "Admin panel", icon: "shield-check" },
    { id: "sharing", name: "Social sharing", icon: "share-2" },
    { id: "offline", name: "Offline mode", icon: "wifi-off" }
  ];

  var PLATFORMS = ["iOS", "Android", "Web"];
  var AUTH = ["Email and password", "Google sign-in", "Apple sign-in", "Phone number code", "Magic link email"];
  var SWATCHES = [
    { name: "Teal", hex: "#0F9D8F" }, { name: "Indigo", hex: "#4F46E5" }, { name: "Coral", hex: "#E8604C" },
    { name: "Emerald", hex: "#15803D" }, { name: "Slate", hex: "#334155" }, { name: "Gold", hex: "#B7791F" },
    { name: "Rose", hex: "#BE185D" }, { name: "Violet", hex: "#7C3AED" }, { name: "Sky", hex: "#0284C7" },
    { name: "Midnight", hex: "#0A0A0B" }
  ];
  var STYLES = ["Minimal", "Bold and colorful", "Playful", "Corporate", "Dark and sleek"];
  var FONTS = ["System (clean)", "Rounded (friendly)", "Serif (editorial)", "Mono (technical)"];
  var STEPS = ["App type", "Basics", "Audience", "Features", "Platform", "Branding", "Backend", "Launch", "Checkout"];

  var SELECTS = {
    ageGroup: ["Under 13", "13 to 17", "18 to 34", "35 to 54", "55 and up", "All ages"],
    logo: ["Generate a placeholder", "Text-only wordmark", "Emoji icon", "I'll upload my own later"],
    backend: ["Not sure, recommend one", "No, front end only", "Yes, hosted backend"],
    database: ["Not sure, recommend one", "None", "Simple (Firebase, Supabase)", "Relational (Postgres, MySQL)"],
    personalData: ["Not sure", "Yes", "No"],
    monetization: ["Free", "Freemium", "Subscription", "One-time purchase", "In-app purchases", "Ads", "Marketplace commission"],
    sampleData: ["Generate realistic sample data", "Start empty"],
    timeline: ["This week", "This month", "In 1 to 3 months", "Just exploring"]
  };

  var EMPTY = {
    category: "", appName: "", tagline: "", purpose: "", problem: "",
    audience: "", ageGroup: "", languages: "", region: "",
    features: [], platforms: [],
    color: "#0F9D8F", style: "Minimal", font: "System (clean)", logo: "Generate a placeholder", emoji: "",
    backend: "Not sure, recommend one", database: "Not sure, recommend one", personalData: "Not sure",
    needsAuth: false, auth: [],
    monetization: "Free", price: "", sampleData: "Generate realistic sample data", timeline: "This month",
    email: "", notes: ""
  };

  /* Example answers per category: one click to a complete, sensible set */
  var EXAMPLES = {
    games: { appName: "Pixel Serpent", tagline: "Retro snake, modern feel", purpose: "A fast arcade snake game with levels, high scores and daily challenges.", problem: "Quick, satisfying play sessions while waiting in line.", audience: "Casual gamers who like retro arcade games", ageGroup: "13 to 17", features: ["profiles", "analytics", "sharing", "offline"], platforms: ["iOS", "Android", "Web"], color: "#7C3AED", style: "Bold and colorful", monetization: "Ads", emoji: "🐍" },
    casino: { appName: "Lucky Lagoon", tagline: "Free-to-play casino fun", purpose: "Social casino with slots and roulette using play credits only.", problem: "Casino excitement with zero real-money risk.", audience: "Adults who enjoy casual casino games", ageGroup: "18 to 34", features: ["profiles", "notifications", "analytics", "payments"], platforms: ["iOS", "Android"], color: "#B7791F", style: "Dark and sleek", monetization: "In-app purchases", emoji: "🎰" },
    entertainment: { appName: "Reel Night", tagline: "Never wonder what to watch", purpose: "Browse movies, shows and podcasts, build a watchlist and rate what you've seen.", problem: "Endless scrolling across streaming apps.", audience: "Movie and TV fans", ageGroup: "18 to 34", features: ["search", "profiles", "sharing", "chat"], platforms: ["iOS", "Android", "Web"], color: "#E8604C", style: "Dark and sleek", monetization: "Freemium", emoji: "🎬" },
    health: { appName: "Daily Bloom", tagline: "Small habits, big change", purpose: "Track daily habits, water intake and mood with streaks and gentle reminders.", problem: "Hard to stay consistent with healthy routines.", audience: "Busy adults building healthier routines", ageGroup: "35 to 54", features: ["notifications", "analytics", "profiles", "booking"], platforms: ["iOS", "Android"], color: "#0F9D8F", style: "Minimal", monetization: "Subscription", price: "$4.99 per month", emoji: "🌱" },
    education: { appName: "QuizQuest", tagline: "Learn something every day", purpose: "Bite-sized quizzes and flashcards across science, history and geography.", problem: "Studying feels like a chore.", audience: "Students and lifelong learners", ageGroup: "13 to 17", features: ["profiles", "analytics", "search", "sharing"], platforms: ["Web", "iOS", "Android"], color: "#4F46E5", style: "Playful", monetization: "Freemium", emoji: "🎓" },
    productivity: { appName: "Focusly", tagline: "Get the right things done", purpose: "Tasks, projects and quick notes in one calm workspace.", problem: "To-dos scattered across sticky notes and apps.", audience: "Freelancers and small teams", ageGroup: "18 to 34", features: ["search", "notifications", "booking", "offline"], platforms: ["Web", "iOS"], color: "#334155", style: "Minimal", monetization: "Subscription", price: "$6 per month", emoji: "✅" },
    social: { appName: "Neighbourly", tagline: "Your street, connected", purpose: "A friendly local feed to share news, events and recommendations with neighbours.", problem: "Neighbours don't know what's happening nearby.", audience: "Residents of local communities", ageGroup: "All ages", features: ["profiles", "chat", "media", "notifications", "maps"], platforms: ["iOS", "Android"], color: "#2563EB", style: "Minimal", needsAuth: true, auth: ["Email and password", "Google sign-in"], monetization: "Ads", emoji: "🏘️" },
    finance: { appName: "PennyWise", tagline: "Know where every dollar goes", purpose: "Track spending against monthly budgets with clear charts.", problem: "Money disappears without a plan.", audience: "Young professionals and families", ageGroup: "18 to 34", features: ["analytics", "notifications", "profiles", "offline"], platforms: ["iOS", "Android", "Web"], color: "#15803D", style: "Corporate", needsAuth: true, auth: ["Email and password", "Apple sign-in"], personalData: "Yes", monetization: "Freemium", emoji: "💰" },
    travel: { appName: "Wayfarer", tagline: "Every trip, perfectly planned", purpose: "Plan trips day by day, keep bookings together and pack with checklists.", problem: "Travel plans scattered across emails and screenshots.", audience: "Leisure travellers and families", ageGroup: "35 to 54", features: ["maps", "booking", "sharing", "offline"], platforms: ["iOS", "Android"], color: "#0284C7", style: "Minimal", monetization: "Freemium", emoji: "✈️" },
    food: { appName: "Harbour Bites", tagline: "Fresh food, fast pickup", purpose: "Browse the menu, customise orders and order ahead for pickup.", problem: "Long waits and phone orders at busy times.", audience: "Local customers of a neighbourhood restaurant", ageGroup: "All ages", features: ["payments", "notifications", "maps", "profiles"], platforms: ["iOS", "Android", "Web"], color: "#C2410C", style: "Bold and colorful", monetization: "Marketplace commission", emoji: "🍔" },
    fitness: { appName: "IronLog", tagline: "Lift, log, level up", purpose: "Log workouts set by set, follow routines and watch your progress.", problem: "Losing track of weights and reps between sessions.", audience: "Gym-goers and home athletes", ageGroup: "18 to 34", features: ["analytics", "profiles", "booking", "notifications"], platforms: ["iOS", "Android"], color: "#DC2626", style: "Dark and sleek", monetization: "Subscription", price: "$7.99 per month", emoji: "🏋️" },
    shopping: { appName: "Maple & Moss", tagline: "Handmade goods, delivered", purpose: "A boutique shop for handmade home goods with wishlist and checkout.", problem: "Small makers need a simple storefront.", audience: "Shoppers who love handmade and local", ageGroup: "35 to 54", features: ["payments", "search", "profiles", "sharing", "notifications"], platforms: ["Web", "iOS", "Android"], color: "#BE185D", style: "Minimal", monetization: "One-time purchase", emoji: "🛍️" },
    kids: { appName: "Tiny Explorers", tagline: "Play, match and learn", purpose: "Kid-safe memory and counting games with big friendly buttons.", problem: "Screen time that is actually educational.", audience: "Kids aged 3 to 7 and their parents", ageGroup: "Under 13", features: ["profiles", "analytics", "offline"], platforms: ["iOS", "Android"], color: "#F59E0B", style: "Playful", personalData: "No", monetization: "One-time purchase", emoji: "🧸" },
    utilities: { appName: "Toolbelt", tagline: "Everyday tools, one tap away", purpose: "Unit converter, tip splitter, timer and dice in one tidy app.", problem: "Too many single-purpose apps on your phone.", audience: "Anyone who wants handy everyday tools", ageGroup: "All ages", features: ["offline", "sharing", "search"], platforms: ["iOS", "Android", "Web"], color: "#0A0A0B", style: "Minimal", monetization: "Free", emoji: "🧰" }
  };

  window.AB_DATA = { PRICING: PRICING, CATEGORIES: CATEGORIES, FEATURES: FEATURES, PLATFORMS: PLATFORMS, AUTH: AUTH, SWATCHES: SWATCHES, STYLES: STYLES, FONTS: FONTS, STEPS: STEPS, SELECTS: SELECTS, EMPTY: EMPTY, EXAMPLES: EXAMPLES };
})();
