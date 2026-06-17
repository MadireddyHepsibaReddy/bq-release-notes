// --- State Variables ---
let rawEntries = [];
let parsedUpdates = [];
let selectedUpdateId = null;
let activeFilter = 'all';
let searchQuery = '';

// --- DOM Selectors ---
const DOM = {
  btnRefresh: document.getElementById('btn-refresh'),
  connectionStatus: document.getElementById('connection-status'),
  statusText: document.querySelector('#connection-status .status-text'),
  pulseDot: document.querySelector('#connection-status .pulse-dot'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  filterTabs: document.querySelectorAll('.tab-btn'),
  feedLoading: document.getElementById('feed-loading'),
  feedEmpty: document.getElementById('feed-empty'),
  btnClearFilters: document.getElementById('btn-clear-filters'),
  releaseFeed: document.getElementById('release-feed'),
  
  composerCard: document.getElementById('composer-card'),
  composerEmpty: document.getElementById('composer-empty'),
  composerActive: document.getElementById('composer-active'),
  composerBadge: document.getElementById('composer-note-badge'),
  composerDate: document.getElementById('composer-note-date'),
  btnDeselectComposer: document.getElementById('btn-deselect-composer'),
  composerOriginalText: document.getElementById('composer-original-text'),
  tweetTextarea: document.getElementById('tweet-textarea'),
  btnResetDraft: document.getElementById('btn-reset-draft'),
  charProgress: document.getElementById('char-progress'),
  charNumber: document.getElementById('char-number'),
  btnCopyTweet: document.getElementById('btn-copy-tweet'),
  btnTweetOut: document.getElementById('btn-tweet-out'),
  
  toastContainer: document.getElementById('toast-container')
};

// --- Constant Configs ---
const MAX_TWEET_CHARS = 280;
const RING_CIRCUMFERENCE = 2 * Math.PI * 14; // Radius of progress ring circle is 14 -> ~88

// --- Initializer ---
document.addEventListener('DOMContentLoaded', () => {
  init();
});

function init() {
  // Setup Event Listeners
  DOM.btnRefresh.addEventListener('click', fetchReleases);
  DOM.searchInput.addEventListener('input', handleSearchInput);
  DOM.searchClear.addEventListener('click', clearSearch);
  DOM.btnClearFilters.addEventListener('click', resetAllFilters);
  DOM.btnDeselectComposer.addEventListener('click', deselectUpdate);
  DOM.btnResetDraft.addEventListener('click', resetTweetToOriginal);
  DOM.tweetTextarea.addEventListener('input', handleTweetTextareaInput);
  DOM.btnCopyTweet.addEventListener('click', copyTweetText);
  DOM.btnTweetOut.addEventListener('click', postToX);

  // Setup tab click listeners
  DOM.filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      DOM.filterTabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      activeFilter = tab.getAttribute('data-filter');
      renderFeed();
    });
  });

  // Circle progress initial stroke
  DOM.charProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;
  DOM.charProgress.style.strokeDashoffset = RING_CIRCUMFERENCE;

  // Fetch initial data
  fetchReleases();
}

// --- Fetch Data ---
async function fetchReleases() {
  setLoadingState(true);
  
  try {
    const response = await fetch('/api/releases');
    const data = await response.json();
    
    if (data.success) {
      rawEntries = data.entries;
      processEntries(rawEntries);
      
      // Update status dot based on feed source
      if (data.source === 'live') {
        DOM.pulseDot.className = 'pulse-dot'; // Green pulse
        DOM.statusText.textContent = 'Live Feed';
      } else {
        DOM.pulseDot.className = 'pulse-dot offline'; // Red/Yellow pulse fallback
        DOM.statusText.textContent = 'Offline Cache';
        showToast('Running in offline mode. Loaded cached release notes.', 'info');
      }
      
      renderFeed();
    } else {
      throw new Error(data.error || 'Failed to fetch release notes.');
    }
  } catch (error) {
    console.error('Fetch error:', error);
    DOM.pulseDot.className = 'pulse-dot offline';
    DOM.statusText.textContent = 'Connection Error';
    showToast(error.message || 'Error fetching release notes.', 'error');
    
    // Show empty state
    DOM.releaseFeed.innerHTML = '';
    DOM.feedEmpty.style.display = 'flex';
  } finally {
    setLoadingState(false);
  }
}

// --- Loading UI State ---
function setLoadingState(isLoading) {
  if (isLoading) {
    DOM.feedLoading.style.display = 'flex';
    DOM.releaseFeed.style.display = 'none';
    DOM.feedEmpty.style.display = 'none';
    DOM.btnRefresh.querySelector('.spinner-icon').classList.add('loading');
    DOM.btnRefresh.disabled = true;
    DOM.pulseDot.className = 'pulse-dot loading';
    DOM.statusText.textContent = 'Connecting...';
  } else {
    DOM.feedLoading.style.display = 'none';
    DOM.releaseFeed.style.display = 'block';
    DOM.btnRefresh.querySelector('.spinner-icon').classList.remove('loading');
    DOM.btnRefresh.disabled = false;
  }
}

// --- Parse XML Entries into Separate Updates ---
function processEntries(entries) {
  parsedUpdates = [];
  
  entries.forEach((entry, entryIndex) => {
    const contentHtml = entry.content;
    const parser = new DOMParser();
    const doc = parser.parseFromString(contentHtml, 'text/html');
    
    // Find all H3 tags which denote individual update blocks
    const h3Elements = doc.querySelectorAll('h3');
    
    if (h3Elements.length === 0) {
      // If there are no H3s, treat the entire entry text as a single update
      parsedUpdates.push({
        id: `update_${entryIndex}_0`,
        date: entry.title,
        type: 'Update',
        html: contentHtml,
        link: entry.link
      });
      return;
    }
    
    h3Elements.forEach((h3, updateIndex) => {
      const type = h3.textContent.trim();
      let htmlContent = '';
      
      // Grab all siblings until the next H3 tag
      let sibling = h3.nextSibling;
      while (sibling) {
        if (sibling.nodeType === Node.ELEMENT_NODE && sibling.tagName === 'H3') {
          break;
        }
        if (sibling.nodeType === Node.ELEMENT_NODE) {
          htmlContent += sibling.outerHTML;
        } else if (sibling.nodeType === Node.TEXT_NODE) {
          htmlContent += sibling.textContent;
        }
        sibling = sibling.nextSibling;
      }
      
      parsedUpdates.push({
        id: `update_${entryIndex}_${updateIndex}`,
        date: entry.title,
        type: type,
        html: htmlContent.trim(),
        link: entry.link
      });
    });
  });
}

// --- Render Feed ---
function renderFeed() {
  DOM.releaseFeed.innerHTML = '';
  
  // Filter parsedUpdates
  const filtered = parsedUpdates.filter(update => {
    // Type Filter Match
    const matchesType = activeFilter === 'all' || update.type.toLowerCase() === activeFilter.toLowerCase();
    
    // Search Query Match (checks type, date, html text contents)
    const textContent = stripHtml(update.html).toLowerCase();
    const cleanSearch = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || 
                          update.type.toLowerCase().includes(cleanSearch) || 
                          update.date.toLowerCase().includes(cleanSearch) || 
                          textContent.includes(cleanSearch);
                          
    return matchesType && matchesSearch;
  });

  if (filtered.length === 0) {
    DOM.feedEmpty.style.display = 'flex';
    DOM.releaseFeed.style.display = 'none';
    return;
  }
  
  DOM.feedEmpty.style.display = 'none';
  DOM.releaseFeed.style.display = 'block';

  // Group filtered results by Date
  const groupedByDate = {};
  filtered.forEach(update => {
    if (!groupedByDate[update.date]) {
      groupedByDate[update.date] = [];
    }
    groupedByDate[update.date].push(update);
  });

  // Build DOM Structure
  Object.keys(groupedByDate).forEach(date => {
    const dateGroup = document.createElement('div');
    dateGroup.className = 'date-group';
    
    // Header for the date group
    const dateHeader = document.createElement('div');
    dateHeader.className = 'date-header';
    
    const dateTitle = document.createElement('h2');
    dateTitle.className = 'date-title';
    dateTitle.textContent = date;
    
    // Extract feed link from the first item
    const linkHref = groupedByDate[date][0].link;
    const dateLink = document.createElement('a');
    dateLink.className = 'date-link';
    dateLink.href = linkHref;
    dateLink.target = '_blank';
    dateLink.rel = 'noopener noreferrer';
    dateLink.innerHTML = `
      <span>Official Release Details</span>
      <svg class="icon-small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
        <polyline points="15 3 21 3 21 9"></polyline>
        <line x1="10" y1="14" x2="21" y2="3"></line>
      </svg>
    `;
    
    dateHeader.appendChild(dateTitle);
    dateHeader.appendChild(dateLink);
    dateGroup.appendChild(dateHeader);
    
    // Container for updates under this date
    const dateItems = document.createElement('div');
    dateItems.className = 'date-items';
    
    groupedByDate[date].forEach(update => {
      const card = document.createElement('div');
      card.className = `update-card ${update.id === selectedUpdateId ? 'selected' : ''}`;
      card.setAttribute('data-id', update.id);
      
      // Assign badge color mapping class
      const badgeClass = getBadgeClass(update.type);
      
      card.innerHTML = `
        <div class="card-header">
          <div class="card-meta">
            <span class="badge ${badgeClass}">${update.type}</span>
            <span class="card-date-badge">${update.date}</span>
          </div>
          <div class="btn-select-indicator"></div>
        </div>
        <div class="card-content">
          ${update.html}
        </div>
      `;
      
      // Let user click card to select for tweeting
      card.addEventListener('click', (e) => {
        // Prevent click events inside the card content anchor tags from hijacking card selection
        if (e.target.tagName === 'A') {
          return;
        }
        selectUpdate(update);
      });
      
      dateItems.appendChild(card);
    });
    
    dateGroup.appendChild(dateItems);
    DOM.releaseFeed.appendChild(dateGroup);
  });
}

// --- Helper: Badge Class mapping ---
function getBadgeClass(type) {
  const t = type.toLowerCase();
  if (t.includes('feature')) return 'badge-feature';
  if (t.includes('issue')) return 'badge-issue';
  if (t.includes('breaking')) return 'badge-breaking';
  if (t.includes('change')) return 'badge-change';
  if (t.includes('announcement') || t.includes('notice')) return 'badge-announcement';
  return 'badge-update';
}

// --- Helper: Strip HTML tags to raw text ---
function stripHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Handle links by appending their text + href for clarity?
  // Let's just grab the textContent, it is cleaner for standard summaries
  return doc.body.textContent || '';
}

// --- Select Update for Composer ---
function selectUpdate(update) {
  selectedUpdateId = update.id;
  
  // Highlight card in feed
  document.querySelectorAll('.update-card').forEach(card => {
    if (card.getAttribute('data-id') === update.id) {
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });
  
  // Activate Composer Panel
  DOM.composerEmpty.style.display = 'none';
  DOM.composerActive.style.display = 'flex';
  
  // Set Composer Header Details
  DOM.composerBadge.className = `badge ${getBadgeClass(update.type)}`;
  DOM.composerBadge.textContent = update.type;
  DOM.composerDate.textContent = update.date;
  
  // Set quote of original text (truncated)
  const cleanOriginal = stripHtml(update.html).trim().replace(/\s+/g, ' ');
  DOM.composerOriginalText.textContent = cleanOriginal;
  
  // Auto-generate tweet draft
  generateDefaultTweet(update);
  
  // Scroll composer into view on mobile
  if (window.innerWidth <= 1024) {
    DOM.composerCard.scrollIntoView({ behavior: 'smooth' });
  }
}

// --- Deselect Composer ---
function deselectUpdate() {
  selectedUpdateId = null;
  document.querySelectorAll('.update-card').forEach(card => card.classList.remove('selected'));
  
  DOM.composerActive.style.display = 'none';
  DOM.composerEmpty.style.display = 'flex';
}

// --- Generate Auto Draft ---
function generateDefaultTweet(update) {
  const cleanText = stripHtml(update.html).trim().replace(/\s+/g, ' ');
  
  // X Twitter URL counting rule is 23 characters for any URL.
  // We'll calculate the limit carefully.
  // Format: "BigQuery Release [Date] - [Type]\n[Text]\n\nLink: [URL]"
  const titlePart = `BigQuery Release (${update.date}) - ${update.type}:\n`;
  const linkPart = `\n\nLink: ${update.link}`;
  
  // Calculate description space
  // We will assume 23 chars for the linkPart URL block instead of actual link length
  const linkMockLength = 23 + 8; // "Link: " (6 chars) + "\n\n" (2 chars) + 23 chars URL = 31
  const titlePartLength = titlePart.length;
  
  const descMaxChars = MAX_TWEET_CHARS - titlePartLength - linkMockLength;
  
  let descText = cleanText;
  if (cleanText.length > descMaxChars) {
    descText = cleanText.substring(0, descMaxChars - 3).trim() + '...';
  }
  
  const defaultTweet = `${titlePart}${descText}${linkPart}`;
  DOM.tweetTextarea.value = defaultTweet;
  updateCharProgress(defaultTweet);
}

function resetTweetToOriginal() {
  if (!selectedUpdateId) return;
  const update = parsedUpdates.find(u => u.id === selectedUpdateId);
  if (update) {
    generateDefaultTweet(update);
    showToast('Tweet draft reset to original update details.', 'info');
  }
}

// --- Textarea Input Handlers ---
function handleTweetTextareaInput(e) {
  updateCharProgress(e.target.value);
}

// --- Update Character Progress Ring ---
function updateCharProgress(text) {
  // Let's perform X/Twitter compliant character count:
  // URLs are always counted as 23 characters.
  // Let's detect URLs in text and count them as 23 characters.
  const urlRegex = /https?:\/\/[^\s]+/g;
  let cleanText = text;
  let urlCount = 0;
  
  // Strip URLs and calculate how many there are
  const urls = text.match(urlRegex) || [];
  urlCount = urls.length;
  
  // Remove URLs from char count calculation and add 23 per URL
  const textWithoutUrls = text.replace(urlRegex, '');
  const totalLength = textWithoutUrls.length + (urlCount * 23);
  
  const charsRemaining = MAX_TWEET_CHARS - totalLength;
  DOM.charNumber.textContent = charsRemaining;
  
  // Update Ring Circle progress
  const progressPercent = Math.min(totalLength / MAX_TWEET_CHARS, 1);
  const offset = RING_CIRCUMFERENCE - (progressPercent * RING_CIRCUMFERENCE);
  DOM.charProgress.style.strokeDashoffset = offset;
  
  // Set Colors & Warning Indicators
  DOM.charNumber.classList.remove('warn', 'danger');
  if (charsRemaining <= 20 && charsRemaining >= 0) {
    DOM.charNumber.classList.add('warn');
    DOM.charProgress.style.stroke = '#f59e0b'; // Orange
  } else if (charsRemaining < 0) {
    DOM.charNumber.classList.add('danger');
    DOM.charProgress.style.stroke = '#ef4444'; // Red
  } else {
    DOM.charProgress.style.stroke = '#3b82f6'; // Blue
  }
  
  // Enable / Disable tweet button based on limit
  if (totalLength === 0 || charsRemaining < 0) {
    DOM.btnTweetOut.disabled = true;
    DOM.btnTweetOut.style.opacity = 0.5;
  } else {
    DOM.btnTweetOut.disabled = false;
    DOM.btnTweetOut.style.opacity = 1;
  }
}

// --- Post to X (Twitter Web Intent) ---
function postToX() {
  const tweetText = DOM.tweetTextarea.value.trim();
  if (!tweetText) return;
  
  // Double check length
  const urlRegex = /https?:\/\/[^\s]+/g;
  const urls = tweetText.match(urlRegex) || [];
  const textWithoutUrls = tweetText.replace(urlRegex, '');
  const count = textWithoutUrls.length + (urls.length * 23);
  
  if (count > MAX_TWEET_CHARS) {
    showToast('Cannot tweet. Your text exceeds 280 characters.', 'error');
    return;
  }
  
  const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
  window.open(intentUrl, '_blank', 'noopener,noreferrer');
  showToast('Opened X (Twitter) composition intent.', 'success');
}

// --- Copy Tweet Text ---
async function copyTweetText() {
  const text = DOM.tweetTextarea.value.trim();
  if (!text) return;
  
  try {
    await navigator.clipboard.writeText(text);
    showToast('Tweet copied to clipboard!', 'success');
  } catch (err) {
    console.error('Failed to copy text: ', err);
    showToast('Failed to copy text. Please select and copy manually.', 'error');
  }
}

// --- Search Filter Logic ---
let searchDebounceTimer;
function handleSearchInput(e) {
  searchQuery = e.target.value;
  
  if (searchQuery.trim().length > 0) {
    DOM.searchClear.style.display = 'block';
  } else {
    DOM.searchClear.style.display = 'none';
  }
  
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    renderFeed();
  }, 250);
}

function clearSearch() {
  DOM.searchInput.value = '';
  searchQuery = '';
  DOM.searchClear.style.display = 'none';
  renderFeed();
}

function resetAllFilters() {
  DOM.searchInput.value = '';
  searchQuery = '';
  DOM.searchClear.style.display = 'none';
  
  // Set Tab Filter back to All
  activeFilter = 'all';
  DOM.filterTabs.forEach(tab => {
    if (tab.getAttribute('data-filter') === 'all') {
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
    } else {
      tab.classList.remove('active');
      tab.setAttribute('aria-selected', 'false');
    }
  });
  
  renderFeed();
  showToast('Filters cleared.', 'info');
}

// --- Toast System ---
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Setup icon
  let iconHtml = '';
  if (type === 'success') {
    iconHtml = `
      <svg class="icon-small" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;
  } else if (type === 'error') {
    iconHtml = `
      <svg class="icon-small" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
      </svg>
    `;
  } else {
    iconHtml = `
      <svg class="icon-small" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="16" x2="12" y2="12"></line>
        <line x1="12" y1="8" x2="12.01" y2="8"></line>
      </svg>
    `;
  }
  
  toast.innerHTML = `
    ${iconHtml}
    <span>${message}</span>
  `;
  
  DOM.toastContainer.appendChild(toast);
  
  // Auto remove toast after 3.5s
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
