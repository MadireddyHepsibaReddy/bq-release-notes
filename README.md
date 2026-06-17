# BigQuery Release Hub 🚀

A premium, high-performance web dashboard built with a **Python Flask backend** and a **plain vanilla HTML5, CSS3, and JavaScript frontend**. It retrieves, parses, categories, and beautifully renders official Google Cloud BigQuery release notes. The application includes a powerful **X (Twitter) Composer** tool that enables developers to instantly draft, customize, and share updates to social media with exact character count validation and one-click intents.

---

## 🏗️ Architecture Overview

The system operates as a single-page dashboard application that fetches Atom XML data from Google Cloud, parses it dynamically, and maps individual updates into responsive UI components:

```mermaid
graph TD
    A[Google Cloud Feed XML] -->|Fetch / HTTP GET| B(Flask Web Server app.py)
    C[Local fallback_feed.xml] -->|Fallback / Offline Mode| B
    B -->|API JSON Response /api/releases| D[Frontend main.js]
    D -->|Split and Parse HTML by H3 Tags| E[Release Update Cards]
    E -->|Fuzzy Search & Tab Filters| F[Interactive Dashboard Grid]
    F -->|Select Card| G[Sidebar Tweet Composer]
    G -->|Interactive Preview & Character Counter| H[Copy & Tweet to X]
```

---

## 🌟 Key Features

1. **Robust Dual-Source Fetching System**:
   - Fetches live release updates directly from the official Google Cloud BigQuery RSS/Atom XML feed at `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
   - Incorporates a local caching fallback mechanism using a pre-fetched `fallback_feed.xml`. If the user is offline or the external network is unreachable, the dashboard loads instantly from the cache and displays a visual connection warning.
2. **Single-Page Refresh Interface**:
   - An asynchronous update button allows updating the release feed without reloading the entire page. Includes a smooth rotating loader animation.
3. **Smart Badges & Multi-Level Parsing**:
   - Automatically segments daily updates (which often group multiple announcements) into individual, clean card modules.
   - Categorizes updates dynamically (e.g. `Feature`, `Issue`, `Change`, `Announcement`, `Breaking`) and paints them with distinct glowing badges.
4. **Fuzzy Search & Tab Filters**:
   - Real-time client-side filter engine matching keywords from titles, descriptions, dates, and categories.
5. **Advanced Tweet Composer & Character Counter**:
   - Selecting a release card auto-populates a tweet draft including the date, type, truncated overview, and direct link.
   - Includes a circular SVG progress ring and a dynamic character countdown reflecting X's unique URL link character-weight policies (where links count as exactly 23 characters).
   - Instant clipboard copying with custom toast slide-in notifications.
   - Integrates with the official X Web Intent helper to open composed tweets directly on social media.

---

## 📂 Project Directory Structure

Click any file name below to view the source code directly:

- 🐍 **Backend Core**:
  - [app.py](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/app.py): Python Flask web server hosting API endpoints and serving frontend templates.
  - [requirements.txt](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/requirements.txt): Lists external dependencies (`Flask` and `requests`).
  - [fallback_feed.xml](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/fallback_feed.xml): The offline cache dataset of BigQuery release updates.
- 🎨 **Frontend Structure**:
  - [templates/index.html](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/templates/index.html): HTML structure defining the header status, search controls, release list grid, and social composer container.
  - [static/css/style.css](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/css/style.css): Custom dark-theme styling, glassmorphic layout tokens, responsive media queries, and transition states.
  - [static/js/main.js](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js): App controller containing data fetching, XML parsing, DOM generation, fuzzy-searching, character counting, and event delegation.

---

## ⚙️ Setup & Installation

Follow the steps below to set up and run the BigQuery Release Hub on your local environment.

### 1. Prerequisites
Make sure you have **Python 3.7+** installed. Confirm by running:
```bash
python --version
```

### 2. Set Up a Virtual Environment (Recommended)
Navigate to the project directory and instantiate an isolated virtual environment:

#### On Windows (PowerShell):
```powershell
# Create environment
python -m venv venv

# Activate environment
.\venv\Scripts\Activate.ps1
```

#### On macOS/Linux:
```bash
# Create environment
python3 -m venv venv

# Activate environment
source venv/bin/activate
```

### 3. Install Dependencies
Use pip to install packages listed in `requirements.txt`:
```bash
pip install -r requirements.txt
```

### 4. Run the Flask Server
Launch the development web server:
```bash
python app.py
```

By default, Flask will host the interface locally at:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 💡 Under the Hood: Code Reference

### Backend Routes (`app.py`)
- **Main Template Render**: The [index](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/app.py#L11-L13) route handles GET requests to `/` and serves the central [index.html](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/templates/index.html) template.
- **Feed Endpoint API**: The [get_releases](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/app.py#L15-L86) route at `/api/releases` performs a GET request to Google Cloud's official XML Feed URL with an 8-second timeout. If unsuccessful, it reads [fallback_feed.xml](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/fallback_feed.xml) and returns structured JSON to the frontend.

### Frontend Logic (`static/js/main.js`)
- **Initialization**: [init](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L48-L80) binds all DOM elements, attaches event listeners, and starts the initial feed load.
- **Asynchronous Pull**: [fetchReleases](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L83-L120) calls `/api/releases` and handles transition loader styles.
- **Dynamic Node Parsing**: [processEntries](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L141-L190) parses the HTML content of the XML feed using `DOMParser`. It loops over H3 headers, separating daily releases into distinct objects containing categories and contents.
- **Fuzzy Rendering**: [renderFeed](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L194-L305) performs matches on user queries and category filters, rendering cards with appropriate layout tags.
- **Interactive Composer**: Selecting cards fires [selectUpdate](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L326-L359), which copies structured text to the composer. [generateDefaultTweet](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L370-L394) compiles a draft containing the date, category, text snippet, and the target link.
- **URL & Character Counting**: [updateCharProgress](file:///C:/Users/Hepsiba/agy-cli-notes/static/js/main.js#L411-L456) calculates total characters according to Twitter's URL-shortening policy (counting links as 23 characters regardless of length) and updates the circular indicator state.
- **Copying & Sharing**: [copyTweetText](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L479-L492) handles writing the tweet to the clipboard and triggers [showToast](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L538-L582), while [postToX](file:///C:/Users/Hepsiba/agy-cli-projects/bq-release-notes/static/js/main.js#L458-L477) opens X Web Intent in a new window.
