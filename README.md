# ☕ Dialed

**Dialed** is a community-driven logging app for home baristas. Stop wasting beans trying to nail a new bag—document your winning recipes, track every variable, and share your dialed-in settings so other home baristas using the same grinder and beans can hit the sweet spot faster.

---

## ✨ Features

* **Structured Brew Logging:** Save dialed-in profiles for every bag of coffee you pull or brew, tracking both hardware and recipe variables.
* **Community Recipe Sharing:** Publish your entries to help others dialing in the exact same beans on the same grinder.
* **Smart Search & Filtering:** Look up entries by roaster, coffee name, roast level, grinder model, or machine to get a reliable starting point before pulling your first shot.
* **Version & Iteration History:** Keep track of adjustments as beans age and rest after their roast date.
* **Personal Coffee Library:** Archive past bags, favorite your best recipes, and quickly revisit go-to parameters when you re-buy a favorite coffee.

---

## 📋 Tracked Parameters

Each entry captures the essential details needed to reproduce a great cup:

| Category | Parameters |
| :--- | :--- |
| **Coffee & Beans** | Roaster, Bean Name / Origin, Roast Level, Roast Date (Days off roast), Process |
| **Hardware** | Grinder Model (plus burr type/calibration if modded), Espresso Machine / Brewer |
| **Grind & Recipe** | Grinder Clicks / Setting, Dose (g), Yield (g or mL), Brew Ratio (e.g., `1:2`), Brew Time (s) |
| **Additional Details** | Water Temperature (°C/°F), Pre-infusion / Pressure Profile, Tasting Notes, Prep Notes (WDT, basket, filter paper) |

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** & **npm**
* A **Supabase** project (for database tables and authentication)

### Installation
```bash
# Clone the repository
git clone [https://github.com/your-username/dialed.git](https://github.com/yourSaadehA/dialed.git)

# Navigate into the project directory
cd dialed

# Install dependencies
npm install

# Start the development server
npm run dev
