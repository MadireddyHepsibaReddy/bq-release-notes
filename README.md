# BigQuery Release Hub 🚀

A modern, high-performance web application built with **Python Flask** and **plain vanilla HTML, CSS, and JavaScript** that fetches, formats, and displays the Google Cloud BigQuery Release Notes. It allows you to quickly search, filter, select, and instantly share release updates on **X (formerly Twitter)** with a single click.

---

## 🌟 Key Features

1. **Live Feed Fetching & Local Caching**: 
   - Dynamically retrieves the official XML Atom feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
   - Incorporates a local caching fallback mechanism using `fallback_feed.xml`. If the network is slow or offline, the app loads immediately and alerts the user.
2. **Single-Page Refresh**:
   - A dedicated "Refresh" button fetches feed updates asynchronously using a client-side API without doing a full page reload.
   - Shows a smooth, rotating spinner on the button while fetching.
   - Live status badge (green for online live, yellow/red for offline/error cache).
3. **Structured Card-Based Feed**:
   - Standard feed entries are parsed and split into individual release cards (e.g. *Features*, *Issues*, *Changes*, *Announcements*, *Breaking Changes*).
   - Multi-colored glowing badges categorize updates at a glance.
4. **Fuzzy Search & Tab-Based Filters**:
   - Filter updates instantaneously by category using the dashboard tabs.
   - Real-time search bar filters card content, titles, dates, or badge types with simple debounce mechanisms.
5. **Interactive Tweet Composer**:
   - Click any card to highlight it and load it into the sidebar Tweet Composer.
   - Auto-generates a clean tweet with the date, type of update, a truncated description (fits within character limits), and the direct link.
   - Fully editable text area so you can customize the draft before sharing.
   - Interactive character counter with a circular progress ring. It uses the X/Twitter counting rules (all links count as 23 characters) and gives yellow/red warning cues as you near the 280-character limit.
   - One-click copy to clipboard with a custom slide-in toast notification.
   - One-click "Tweet" button that opens X (Twitter) Web Intents in a new tab with your pre-filled content.

---

## 📂 Project Structure

```text
bq-release-notes/
│
├── app.py                # Flask Backend server
├── requirements.txt      # Python dependencies (Flask & requests)
├── fallback_feed.xml     # Offline cache/fallback copy of the XML feed
├── README.md             # Project documentation (this file)
│
├── templates/
│   └── index.html        # Front-end dashboard structure
│
└── static/
    ├── css/
    │   └── style.css     # Premium dark-theme CSS & micro-animations
    └── js/
        └── main.js       # Client-side feed parsing, filtering, & composer logic
```

---

## ⚙️ Setup & Installation

Follow these steps to run the application on your computer:

### 1. Prerequisite
Make sure you have **Python 3.7+** installed. You can check your Python version by running:
```bash
python --version
```

### 2. Set Up a Virtual Environment (Recommended)
Navigate to this project folder in your command line, and create a Python virtual environment:
```bash
# Create the environment
python -m venv venv

# Activate it (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# OR Activate it (Windows Command Prompt)
.\venv\Scripts\activate.bat

# OR Activate it (macOS/Linux)
source venv/bin/activate
```

### 3. Install Dependencies
Install the required packages using `pip`:
```bash
pip install -r requirements.txt
```

### 4. Start the Application
Run the Flask server:
```bash
python app.py
```

By default, Flask will host the app at:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

Open this URL in your web browser to access the dashboard!

---

## 💡 How It Works under the Hood

- **Backend (`app.py`)**: Consumes the RSS/Atom XML feed via Python's standard `requests` library. It uses the built-in `xml.etree.ElementTree` parser to map the Atom XML nodes (like `<title>`, `<updated>`, `<link>`, and HTML `<content>`) into structured JSON and sends it to the frontend via the `/api/releases` route.
- **Frontend CSS (`style.css`)**: Styled as a high-end SaaS dashboard. Includes gradient badges for feature categories, glowing glassmorphism boxes, responsive grids, custom scrollbars, and keyframe animations for spinner rotation and toast notifications.
- **Frontend JavaScript (`main.js`)**: Leverages `DOMParser` to parse the HTML descriptions in the XML feed, splitting daily releases (which often bundle multiple features and issues) into distinct, shareable cards. It also features character limits calculations that mimic X's handling of URLs.
