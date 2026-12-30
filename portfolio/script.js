/* Portfolio JavaScript - Fixed navigation with lazy DOM access */

// Domain color mapping (accents for icons/previews; darker accessible variants for white-text buttons)
const DOMAIN_COLORS = {
  'ML/AI': '#8b5cf6',
  'Data Science/Stats': '#3b82f6',
  'Software Engineering': '#10b981',
  'Viz/Analysis': '#f97316'
};

const DOMAIN_BUTTON_COLORS = {
  'ML/AI': '#6d28d9',
  'Data Science/Stats': '#1d4ed8',
  'Software Engineering': '#047857',
  'Viz/Analysis': '#c2410c'
};

const FOLDER_NAMES = {
  personal: 'Personal',
  'open-source': 'Open Source',
  research: 'Research',
  coursework: 'Coursework'
};

const FOLDER_TITLES = {
  personal: 'Personal Projects',
  'open-source': 'Open Source',
  research: 'Research',
  coursework: 'Coursework/Learning'
};

const DEFAULT_PROFILE = {
  name: 'Shubhan Chari',
  tagline: 'Statistics and Computer Science at UIUC. Minors in Data Science and Informatics.',
  email: 'chari.shu8@gmail.com',
  github: 'https://github.com/ShubhanC',
  linkedin: 'https://linkedin.com/in/shubhanchari'
};

// State definitions
const STATES = {
  LOCK: 'lock',
  HOME: 'home',
  FOLDER: 'folder',
  PROJECT_DETAIL: 'project_detail',
  VIDEO: 'video',
  CONTACTS: 'contacts',
  NOTES: 'notes'
};

const VIDEO_SOURCES = {
  google_maps: 'assets/videos/google_maps.mp4',
  photos: 'assets/videos/photos.mp4',
  pinterest: 'assets/videos/pinterest.mp4',
  github: 'assets/videos/github.mp4'
};

const VIDEO_POSTERS = {
  google_maps: 'assets/video-posters/google_maps.webp',
  photos: 'assets/video-posters/photos.webp',
  pinterest: 'assets/video-posters/pinterest.webp',
  github: 'assets/video-posters/github.webp'
};

const CONTACT_SVGS = {
  avatar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2" fill="currentColor"/><path d="M4.2 20c0-3.9 3.5-6.6 7.8-6.6s7.8 2.7 7.8 6.6" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
  github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.51c.48.09.65-.2.65-.46v-1.76c-2.65.58-3.21-1.12-3.21-1.12-.43-1.1-1.06-1.4-1.06-1.4-.87-.6.07-.58.07-.58.96.07 1.46.98 1.46.98.85 1.46 2.24 1.04 2.78.8.09-.62.34-1.04.61-1.28-2.12-.24-4.34-1.06-4.34-4.7 0-1.04.37-1.89.98-2.55-.1-.24-.42-1.21.1-2.52 0 0 .8-.26 2.61.97a9.06 9.06 0 0 1 4.76 0c1.82-1.23 2.61-.97 2.61-.97.52 1.31.2 2.28.1 2.52.61.66.98 1.51.98 2.55 0 3.65-2.23 4.46-4.35 4.7.35.3.65.88.65 1.77v2.62c0 .26.17.55.66.46A9.5 9.5 0 0 0 12 2.5Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.94 8.5a1.56 1.56 0 1 1 0-3.12 1.56 1.56 0 0 1 0 3.12ZM5.6 10h2.68v8.4H5.6V10Zm4.34 0h2.57v1.15h.04c.36-.68 1.23-1.4 2.54-1.4 2.71 0 3.21 1.78 3.21 4.1v4.55h-2.67v-4.03c0-.96-.02-2.2-1.34-2.2-1.35 0-1.55 1.05-1.55 2.13v4.1H9.94V10Z"/></svg>',
  resume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5L14 3.5Z"/><path d="M14 3.5v5h5"/><path d="M9 13h6M9 16.5h4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="10.5" height="10.5" rx="2"/><path d="M5.5 15V6.5a2 2 0 0 1 2-2H16"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>'
};

function formatDisplayUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return (parsed.host + parsed.pathname).replace(/^www\./, '').replace(/\/$/, '');
  } catch {
    return url;
  }
}

function renderProjectIconMarkup(project, imgClass) {
  const initial = escapeHtml(project.title.trim().charAt(0).toUpperCase());
  const iconPath = safeUrl(project.icon ? `assets/${project.icon}` : '', { allowRelative: true });
  if (!iconPath) return initial;
  return `<img src="${escapeHtml(iconPath)}" class="${imgClass}" alt="" loading="lazy" decoding="async" />`;
}

// Global state
let currentState = null;
let isAnimating = false;
let folderContext = null;
let homeFocusSelector = null;
let lockClockInterval = null;
let currentProject = null;
let isHandlingPopState = false;
let pendingAction = null;

// Retroactive video preloading cache (populated once after unlocking to Home)
const VIDEO_PRELOAD_ORDER = ['google_maps', 'photos', 'pinterest', 'github'];
const preloadedVideoUrls = new Map();
let videoPreloadStarted = false;
let postersPreloaded = false;

function shouldSkipBackgroundPreload() {
  const conn = navigator.connection;
  if (!conn) return false;
  return Boolean(conn.saveData) || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

function preloadPosters() {
  if (postersPreloaded) return;
  postersPreloaded = true;
  Object.values(VIDEO_POSTERS).forEach(src => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  });
}

async function waitUntilNotInVideo() {
  while (currentState === STATES.VIDEO) {
    await new Promise(resolve => setTimeout(resolve, 400));
  }
}

async function preloadVideosInBackground() {
  if (videoPreloadStarted || shouldSkipBackgroundPreload()) return;
  videoPreloadStarted = true;
  preloadPosters();

  for (const appId of VIDEO_PRELOAD_ORDER) {
    if (preloadedVideoUrls.has(appId)) continue;
    await waitUntilNotInVideo();
    const src = VIDEO_SOURCES[appId];
    if (!src) continue;
    try {
      const response = await fetch(src, { cache: 'force-cache' });
      if (!response.ok) continue;
      const blob = await response.blob();
      // Reuse the in-memory object URL so videos play instantly with zero buffering pause.
      preloadedVideoUrls.set(appId, URL.createObjectURL(blob));
    } catch {
      // Ignore transient network failures; openVideo falls back to the source URL.
    }
  }
}

function scheduleVideoPreload() {
  if (videoPreloadStarted) return;
  const run = () => { void preloadVideosInBackground(); };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 300);
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function safeUrl(value, { allowMailto = false, allowRelative = false } = {}) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (allowRelative && !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) && !trimmed.startsWith('//')) {
    return encodeURI(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    if (allowMailto && parsed.protocol === 'mailto:') return parsed.href;
  } catch {
    return '';
  }
  return '';
}

function getProfile() {
  return { ...DEFAULT_PROFILE, ...(window.APP_DATA?.profile || {}) };
}

function formatLockTime(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  const hour = parts.find(p => p.type === 'hour')?.value ?? '00';
  const minute = parts.find(p => p.type === 'minute')?.value ?? '00';
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

function formatLockDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
}

function clearLockClock() {
  if (lockClockInterval !== null) {
    clearInterval(lockClockInterval);
    lockClockInterval = null;
  }
}

function updateLockClock() {
  const timeEl = document.querySelector('.lock-time');
  const dateEl = document.querySelector('.lock-date');
  if (!timeEl || !dateEl) {
    clearLockClock();
    return;
  }
  const now = new Date();
  timeEl.textContent = formatLockTime(now);
  dateEl.textContent = formatLockDate(now);
}

// Lazy DOM access - gets elements when needed, not at load time
function getScreenContent() {
  return document.getElementById('screen-content');
}

function disposeActiveVideo(screenContent) {
  const video = screenContent?.querySelector('#app-video');
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

function stateToHash(state, data = {}) {
  switch (state) {
    case STATES.HOME:
      return '#home';
    case STATES.FOLDER:
      return folderContext?.folder ? `#folder/${encodeURIComponent(folderContext.folder)}` : '#home';
    case STATES.PROJECT_DETAIL:
      return data?.id ? `#project/${encodeURIComponent(data.id)}` : '#home';
    case STATES.VIDEO:
      return data?.appId ? `#video/${encodeURIComponent(data.appId)}` : '#home';
    case STATES.CONTACTS:
      return '#contacts';
    case STATES.NOTES:
      return '#notes';
    default:
      return '';
  }
}

function showError(message, buttonLabel, retry) {
  const screen = getScreenContent();
  screen.innerHTML = '<div class="screen-message"><p role="alert"></p><button type="button" class="retry-button"></button></div>';
  screen.querySelector('p').textContent = message;
  const button = screen.querySelector('button');
  button.textContent = buttonLabel;
  button.addEventListener('click', retry);
  return button;
}

// Load data and initialize
async function init() {
  const screen = getScreenContent();
  const restoreFocus = screen.contains(document.activeElement);
  screen.innerHTML = '<div class="screen-message" role="status">Loading portfolio…</div>';
  try {
    const response = await fetch('data/projects.json');
    if (!response.ok) throw new Error(`Project request failed (${response.status})`);
    const data = await response.json();
    if (!Array.isArray(data?.projects) || !data.projects.every(project =>
      project && ['id', 'folder', 'title', 'category', 'description'].every(
        key => typeof project[key] === 'string'
      ) && (project.tags == null || (
        Array.isArray(project.tags) && project.tags.every(tag => typeof tag === 'string')
      )) && (project.status == null || typeof project.status === 'string')
        && (project.url == null || typeof project.url === 'string')
        && (project.github == null || typeof project.github === 'string')
    )) throw new Error('Invalid project data');

    window.APP_DATA = data;
    if (!restoreHashView(location.hash)) {
      renderLockScreen();
      if (restoreFocus) screen.querySelector('button')?.focus();
    }
  } catch (error) {
    console.error('Failed to load portfolio data:', error);
    showError('Could not load the portfolio.', 'Retry', init).focus();
  }
}

// Render lock screen
function renderLockScreen() {
  const screenContent = getScreenContent();
  if (!screenContent) return;

  clearLockClock();
  const profile = getProfile();
  const now = new Date();
  const time = formatLockTime(now);
  const date = formatLockDate(now);

  screenContent.innerHTML = `
    <div class="view lock-screen" id="lock-screen">
      <div class="wallpaper"></div>
      <div class="lock-content">
        <div class="lock-time">${escapeHtml(time)}</div>
        <div class="lock-date">${escapeHtml(date)}</div>
        <h1 class="lock-name">${escapeHtml(profile.name)}</h1>
        <p class="lock-tagline">${escapeHtml(profile.tagline)}</p>
      </div>
      <button type="button" class="unlock-hint" aria-label="Unlock portfolio">Tap to unlock</button>
    </div>
  `;

  currentState = STATES.LOCK;
  const homeBar = document.getElementById('home-bar');
  if (homeBar) homeBar.disabled = true;

  lockClockInterval = setInterval(updateLockClock, 15_000);

  const lockScreen = document.getElementById('lock-screen');
  if (lockScreen) {
    lockScreen.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      navigateTo(STATES.HOME);
    });
  }
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

// Simple transition helper
function fadeTransition(element, fromOpacity, toOpacity, duration) {
  if (!element || prefersReducedMotion()) {
    if (element) element.style.opacity = String(toOpacity);
    return Promise.resolve();
  }
  return new Promise(resolve => {
    element.style.transition = `opacity ${duration}ms ease`;
    element.style.opacity = fromOpacity;
    setTimeout(() => {
      element.style.opacity = toOpacity;
      setTimeout(resolve, duration);
    }, 10);
  });
}

function fitPhoneToViewport() {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const padding = 2 * parseFloat(styles.getPropertyValue('--phone-frame-padding'));
  const width = parseFloat(styles.getPropertyValue('--phone-width')) + padding;
  const height = parseFloat(styles.getPropertyValue('--phone-height')) + padding;
  const scale = Math.min(0.8, (root.clientWidth - 24) / width, (root.clientHeight - 24) / height);
  root.style.setProperty('--phone-scale', scale);
  window.updatePhoneSquircles?.(scale);
}

function restoreHashView(hash) {
  if (!window.APP_DATA || !hash || hash === '#') return false;
  const screenContent = getScreenContent();
  const homeBar = document.getElementById('home-bar');
  const finish = (state) => {
    currentState = state;
    if (homeBar) homeBar.disabled = state === STATES.LOCK || state === STATES.HOME;
    const focusTarget = state === STATES.HOME ? '.home-screen' : 'button:not([hidden])';
    (screenContent.querySelector(focusTarget) || homeBar)?.focus();
    return true;
  };

  let raw;
  try {
    raw = decodeURIComponent(hash.slice(1));
  } catch {
    return false;
  }

  if (raw === 'home') {
    clearLockClock();
    disposeActiveVideo(screenContent);
    currentProject = null;
    renderHomeScreen();
    scheduleVideoPreload();
    return finish(STATES.HOME);
  }
  if (raw === 'contacts') {
    clearLockClock();
    disposeActiveVideo(screenContent);
    renderContacts();
    return finish(STATES.CONTACTS);
  }
  if (raw === 'notes') {
    clearLockClock();
    disposeActiveVideo(screenContent);
    renderNotes();
    return finish(STATES.NOTES);
  }
  if (raw.startsWith('folder/')) {
    const folder = raw.slice('folder/'.length);
    const projects = window.APP_DATA.projects.filter(p => p.folder === folder);
    if (projects.length > 0) {
      clearLockClock();
      disposeActiveVideo(screenContent);
      folderContext = { folder, projects };
      renderFolder();
      return finish(STATES.FOLDER);
    }
  }
  if (raw.startsWith('project/')) {
    const id = raw.slice('project/'.length);
    const project = window.APP_DATA.projects.find(p => p.id === id);
    if (project) {
      clearLockClock();
      disposeActiveVideo(screenContent);
      const folderProjects = window.APP_DATA.projects.filter(p => p.folder === project.folder);
      folderContext = folderProjects.length ? { folder: project.folder, projects: folderProjects } : null;
      currentProject = project;
      renderProjectDetail(project);
      return finish(STATES.PROJECT_DETAIL);
    }
  }
  if (raw.startsWith('video/')) {
    const appId = raw.slice('video/'.length);
    if (appId) {
      clearLockClock();
      disposeActiveVideo(screenContent);
      openVideo(appId);
      return finish(STATES.VIDEO);
    }
  }
  return false;
}

// Navigate to state
async function navigateTo(state, data = {}, { updateHistory = true, queueIfAnimating = false } = {}) {
  if (isAnimating) {
    if (queueIfAnimating) {
      pendingAction = () => navigateTo(state, data, { updateHistory });
    }
    return;
  }
  isAnimating = true;

  const screenContent = getScreenContent();
  const homeBar = document.getElementById('home-bar');
  const commitState = () => {
    currentState = state;
    homeBar.disabled = state === STATES.LOCK || state === STATES.HOME;
    if (updateHistory && !isHandlingPopState) {
      const nextHash = stateToHash(state, data);
      if (location.hash !== nextHash) {
        const entry = { state };
        if (state === STATES.PROJECT_DETAIL && folderContext?.folder) {
          entry.fromFolder = folderContext.folder;
        }
        if (nextHash) {
          history.pushState(entry, '', nextHash);
        } else {
          history.pushState(entry, '', location.pathname + location.search);
        }
      }
    }
  };

  try {
    clearLockClock();
    disposeActiveVideo(screenContent);

    if (state === STATES.HOME) {
      currentProject = null;
    }

    // Start playback in the icon's click handler so mobile browsers allow audio.
    if (state === STATES.VIDEO && VIDEO_SOURCES[data.appId]) {
      openVideo(data.appId);
      commitState();
    } else {
      screenContent.inert = true;
      await fadeTransition(screenContent, 1, 0, 150);
      switch (state) {
        case STATES.LOCK:
          renderLockScreen();
          break;
        case STATES.HOME:
          renderHomeScreen();
          break;
        case STATES.FOLDER:
          renderFolder();
          break;
        case STATES.PROJECT_DETAIL:
          currentProject = data;
          renderProjectDetail(data);
          break;
        case STATES.VIDEO:
          openVideo(data.appId);
          break;
        case STATES.CONTACTS:
          renderContacts();
          break;
        case STATES.NOTES:
          renderNotes();
          break;
      }
      commitState();
      await fadeTransition(screenContent, 0, 1, 200);
    }
    screenContent.inert = false;

    if (state === STATES.HOME) {
      scheduleVideoPreload();
    }

    const focusTarget = state === STATES.HOME
      ? '.home-screen'
      : state === STATES.LOCK
        ? '.unlock-hint'
        : 'button:not([hidden])';
    (screenContent.querySelector(focusTarget) || homeBar).focus();
  } catch (error) {
    console.error('Could not open portfolio view:', error);
    screenContent.style.opacity = '1';
    screenContent.inert = false;
    showError('Could not open this screen.', 'Return home', () => navigateTo(STATES.HOME)).focus();
  } finally {
    isAnimating = false;
    if (pendingAction) {
      const next = pendingAction;
      pendingAction = null;
      next();
    }
  }
}

// Render home screen
function renderHomeScreen() {
  const screenContent = getScreenContent();
  if (!screenContent || !window.APP_DATA) return;

  const projects = window.APP_DATA.projects;
  const folders = ['personal', 'open-source', 'research', 'coursework'];

  // Group projects by folder
  const folderProjects = {};
  folders.forEach(folder => {
    folderProjects[folder] = projects.filter(p => p.folder === folder);
  });

  // Get all folders that have projects
  const activeFolders = folders.filter(f => folderProjects[f].length > 0);

  // Utility apps with file extensions
  const utilityApps = [
    { name: 'Maps', appId: 'google_maps', ext: 'webp' },
    { name: 'Photos', appId: 'photos', ext: 'webp' },
    { name: 'Pinterest', appId: 'pinterest', ext: 'svg' },
    { name: 'GitHub', appId: 'github', ext: 'svg' },
    { name: 'Canva', appId: 'canva', ext: 'png' }
  ];

  let html = '<div class="view home-screen" tabindex="-1">';
  html += `<h1 class="sr-only">${escapeHtml(getProfile().name)} Portfolio</h1>`;
  html += '<div class="home-grid">';

  // Render folder icons with domain-colored mini previews
  activeFolders.forEach(folder => {
    const miniIcons = folderProjects[folder]
      .slice(0, 4)
      .map(project => {
        const color = DOMAIN_COLORS[project.category] || '#6c7ae0';
        return `<span class="mini-icon" style="background: ${color};"></span>`;
      })
      .join('');

    html += `
      <button type="button" class="app-icon-wrapper" data-folder="${escapeHtml(folder)}">
        <span class="app-icon folder-icon" aria-hidden="true">
          <span class="mini-icons">${miniIcons}</span>
        </span>
        <span class="app-label">${escapeHtml(FOLDER_NAMES[folder] || folder)}</span>
      </button>
    `;
  });

  // Render utility apps
  utilityApps.forEach(app => {
    html += `
      <button type="button" class="app-icon-wrapper" data-app="${escapeHtml(app.appId)}">
        <span class="app-icon app-icon-utility" style="background-image: url('assets/icons/${escapeHtml(app.appId)}.${escapeHtml(app.ext)}');"></span>
        <span class="app-label">${escapeHtml(app.name)}</span>
      </button>
    `;
  });

  html += '</div>';
  html += '<div class="dock">';
  html += '<button type="button" class="dock-item" data-action="contacts"><img src="assets/icons/contacts.webp" class="dock-icon" alt="Contacts"/></button>';
  html += '<button type="button" class="dock-item" data-action="notes"><img src="assets/icons/notes.svg" class="dock-icon" alt="Notes"/></button>';
  html += '<button type="button" class="dock-item" data-action="video" data-app="camera"><img src="assets/icons/camera.webp" class="dock-icon" alt="Camera"/></button>';
  html += '<button type="button" class="dock-item" data-action="video" data-app="spotify"><img src="assets/icons/spotify.png" class="dock-icon" alt="Spotify"/></button>';
  html += '</div>';
  html += '</div>';

  screenContent.innerHTML = html;

  // Attach event listeners
  attachHomeScreenListeners();
}

// Attach home screen event listeners
function attachHomeScreenListeners() {
  // Capture the launcher before navigation replaces the home screen.
  document.querySelector('.home-screen').addEventListener('click', event => {
    const button = event.target.closest('button');
    const key = button && ['folder', 'app', 'action'].find(key => button.dataset[key]);
    if (key) homeFocusSelector = `button[data-${key}="${CSS.escape(button.dataset[key])}"]`;
  }, { capture: true });

  // Folder clicks
  document.querySelectorAll('.app-icon-wrapper[data-folder]').forEach(wrapper => {
    wrapper.addEventListener('click', () => {
      const folder = wrapper.dataset.folder;
      const projects = window.APP_DATA.projects.filter(p => p.folder === folder);

      folderContext = { folder, projects };
      navigateTo(STATES.FOLDER);
    });
  });

  // Utility app clicks
  document.querySelectorAll('.app-icon-wrapper[data-app]').forEach(wrapper => {
    wrapper.addEventListener('click', () => {
      navigateTo(STATES.VIDEO, { appId: wrapper.dataset.app });
    });
  });

  // Dock item clicks
  document.querySelectorAll('.dock-item').forEach(item => {
    item.addEventListener('click', () => {
      const action = item.dataset.action;
      if (action === 'contacts') {
        navigateTo(STATES.CONTACTS);
      } else if (action === 'notes') {
        navigateTo(STATES.NOTES);
      } else if (action === 'video') {
        navigateTo(STATES.VIDEO, { appId: item.dataset.app });
      }
    });
  });
}

// Render folder popup
function renderFolder() {
  const screenContent = getScreenContent();
  if (!screenContent || !folderContext) return;

  const { folder, projects } = folderContext;
  const folderTitle = FOLDER_TITLES[folder] || folder;

  let html = '<div class="view folder-popup">';
  html += '<div class="popup-backdrop"></div>';
  html += '<div class="popup-content">';
  html += `<h1 class="sr-only">${escapeHtml(folderTitle)}</h1>`;
  html += `<button type="button" class="popup-header" aria-label="${escapeHtml(folderTitle)} — return home"><span class="folder-back-icon" aria-hidden="true">←</span><span class="folder-title-text">${escapeHtml(folderTitle)}</span></button>`;
  html += '<div class="folder-scroll">';

  projects.forEach(project => {
    const domainColor = DOMAIN_COLORS[project.category] || '#6c7ae0';
    html += `
      <button type="button" class="folder-item" data-project-id="${escapeHtml(project.id)}">
        <span class="folder-item-icon" style="background: ${domainColor};" aria-hidden="true">
          ${renderProjectIconMarkup(project, 'folder-item-icon-img')}
        </span>
        <span class="folder-item-info">
          <span class="folder-item-title">${escapeHtml(project.title)}</span>
          <span class="folder-item-category">${escapeHtml(project.category)}</span>
        </span>
      </button>
    `;
  });

  html += '</div></div></div>';

  screenContent.innerHTML = html;

  // Back button
  const header = document.querySelector('.popup-header');
  if (header) {
    header.addEventListener('click', () => navigateTo(STATES.HOME));
  }

  // Folder item clicks
  document.querySelectorAll('.folder-item').forEach(item => {
    item.addEventListener('click', () => {
      const projectId = item.dataset.projectId;
      const project = projects.find(p => p.id === projectId);
      if (project) {
        navigateTo(STATES.PROJECT_DETAIL, project);
      }
    });
  });
}

// Render project detail
function renderProjectDetail(project) {
  const screenContent = getScreenContent();
  if (!screenContent || !project) return;

  const hasKnownStatus = project.status === 'complete' || project.status === 'in-progress';
  const statusText = project.status === 'complete' ? 'Complete' : 'In Progress';
  const statusClass = project.status === 'complete' ? 'status-complete' : 'status-in-progress';
  const domainColor = DOMAIN_COLORS[project.category] || '#6c7ae0';
  const domainBtnColor = DOMAIN_BUTTON_COLORS[project.category] || '#4f46e5';
  const hasFolderBack = Boolean(folderContext?.projects?.some(p => p.id === project.id));
  const backLabel = hasFolderBack
    ? `Back to ${FOLDER_TITLES[folderContext.folder] || folderContext.folder}`
    : 'Return home';
  const projectUrl = safeUrl(project.url);
  const githubUrl = safeUrl(project.github);

  let html = '<div class="view project-detail">';
  html += '<div class="detail-header">';
  html += `<button type="button" class="back-button" id="detail-back" aria-label="${escapeHtml(backLabel)}">←</button>`;
  html += `<div class="detail-icon" style="background: ${domainColor};" aria-hidden="true">${renderProjectIconMarkup(project, 'detail-icon-img')}</div>`;
  if (hasKnownStatus) {
    html += `<div class="status-indicator ${statusClass}">${statusText}</div>`;
  }
  html += '</div>';
  html += '<div class="detail-content">';
  html += `<h1 class="detail-title">${escapeHtml(project.title)}</h1>`;
  html += `<p class="detail-description">${escapeHtml(project.description)}</p>`;

  if (project.tags && project.tags.length > 0) {
    html += '<div class="tags">';
    project.tags.forEach(tag => {
      html += `<span class="tag">${escapeHtml(tag)}</span>`;
    });
    html += '</div>';
  }

  if (projectUrl || githubUrl) {
    html += '<div class="action-buttons">';
    if (projectUrl) {
      const btnText = project.type === 'iframe' ? 'Open App' : 'Visit Site';
      html += `<a href="${escapeHtml(projectUrl)}" target="_blank" rel="noopener noreferrer" class="action-btn action-primary" style="background: ${domainBtnColor};">${btnText}</a>`;
    }
    if (githubUrl) {
      html += `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="action-btn action-secondary">View Code</a>`;
    }
    html += '</div>';
  }

  html += '</div></div>';

  screenContent.innerHTML = html;

  const backBtn = document.getElementById('detail-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (hasFolderBack) {
        returnFromProjectDetail();
      } else {
        navigateTo(STATES.HOME);
      }
    });
  }
}

// Open video
function openVideo(appId) {
  const screenContent = getScreenContent();
  if (!screenContent || !appId) return;

  const fallbackSource = VIDEO_SOURCES[appId];
  if (fallbackSource) {
    const source = preloadedVideoUrls.get(appId) || fallbackSource;
    const poster = VIDEO_POSTERS[appId];
    const posterAttr = poster ? ` poster="${escapeHtml(poster)}"` : '';
    screenContent.innerHTML = `
      <div class="view video-view">
        <video id="app-video" src="${escapeHtml(source)}"${posterAttr} playsinline preload="auto"></video>
        <button type="button" class="video-return-btn" id="video-return-btn" hidden>Return home</button>
        <button type="button" class="video-error" id="video-error" hidden>Unable to play this video. Return home.</button>
      </div>
    `;

    const video = document.getElementById('app-video');
    const returnBtn = document.getElementById('video-return-btn');
    const errorMessage = document.getElementById('video-error');
    const returnHome = () => navigateTo(STATES.HOME);

    video.addEventListener('click', returnHome);
    video.addEventListener('ended', returnHome);
    returnBtn.addEventListener('click', returnHome);
    errorMessage.addEventListener('click', returnHome);
    video.addEventListener('error', () => {
      video.hidden = true;
      returnBtn.hidden = true;
      errorMessage.hidden = false;
    });
    video.play().catch(() => {
      // Keep native controls and an explicit return button when autoplay is blocked.
      video.removeEventListener('click', returnHome);
      video.controls = true;
      returnBtn.hidden = false;
    });
    return;
  }

  const html = `
    <button type="button" class="view video-view video-placeholder-view" aria-label="Demo video coming soon. Return home.">
      <span class="placeholder-content">
        <span class="placeholder-icon" aria-hidden="true">🎬</span>
        <span>Demo video coming soon</span>
      </span>
    </button>
  `;

  screenContent.innerHTML = html;
  screenContent.querySelector('.video-view').addEventListener('click', () => navigateTo(STATES.HOME));
}

// Render contacts card
function renderContacts() {
  const screenContent = getScreenContent();
  if (!screenContent) return;

  const profile = getProfile();
  const email = safeUrl(`mailto:${profile.email}`, { allowMailto: true });
  const github = safeUrl(profile.github);
  const linkedin = safeUrl(profile.linkedin);
  const resumeHref = safeUrl('Shubhan_ML_Resume.pdf', { allowRelative: true });

  const quickActions = [
    email && { label: 'Email', href: email, icon: CONTACT_SVGS.mail, external: false },
    github && { label: 'GitHub', href: github, icon: CONTACT_SVGS.github, external: true },
    linkedin && { label: 'LinkedIn', href: linkedin, icon: CONTACT_SVGS.linkedin, external: true },
    resumeHref && { label: 'Resume', href: resumeHref, icon: CONTACT_SVGS.resume, external: true }
  ].filter(Boolean);

  let html = '<div class="view contacts-view">';
  html += '<div class="contacts-topbar">';
  html += '<button type="button" class="back-button" id="contacts-back" aria-label="Return home">←</button>';
  html += '<span class="contacts-topbar-label">Contacts</span>';
  html += '</div>';

  html += '<div class="contacts-scroll">';
  html += '<div class="contacts-hero">';
  html += `<div class="contacts-avatar" aria-hidden="true">${CONTACT_SVGS.avatar}</div>`;
  html += `<h1 class="contacts-name">${escapeHtml(profile.name)}</h1>`;
  html += `<p class="contacts-subtitle">${escapeHtml(profile.tagline)}</p>`;
  html += '</div>';

  html += '<div class="contacts-actions">';
  quickActions.forEach(action => {
    const extAttrs = action.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    html += `<a href="${escapeHtml(action.href)}"${extAttrs} class="contacts-action-tile">`;
    html += `<span class="contacts-action-icon">${action.icon}</span>`;
    html += `<span class="contacts-action-label">${escapeHtml(action.label)}</span>`;
    html += '</a>';
  });
  html += '</div>';

  html += '<div class="ios-card">';
  if (email) {
    html += '<div class="ios-row ios-row-split">';
    html += `<a href="${escapeHtml(email)}" class="ios-row-main">`;
    html += '<span class="ios-row-label">email</span>';
    html += `<span class="ios-row-value ios-row-link">${escapeHtml(profile.email)}</span>`;
    html += '</a>';
    html += `<button type="button" class="ios-copy-btn" id="copy-email-btn" aria-label="Copy email address">${CONTACT_SVGS.copy}</button>`;
    html += '</div>';
  }
  if (github) {
    html += `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer" class="ios-row ios-row-interactive">`;
    html += '<span class="ios-row-main">';
    html += '<span class="ios-row-label">github</span>';
    html += `<span class="ios-row-value">${escapeHtml(formatDisplayUrl(github))}</span>`;
    html += '</span>';
    html += `<span class="ios-row-chevron">${CONTACT_SVGS.external}</span>`;
    html += '</a>';
  }
  if (linkedin) {
    html += `<a href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer" class="ios-row ios-row-interactive">`;
    html += '<span class="ios-row-main">';
    html += '<span class="ios-row-label">linkedin</span>';
    html += `<span class="ios-row-value">${escapeHtml(formatDisplayUrl(linkedin))}</span>`;
    html += '</span>';
    html += `<span class="ios-row-chevron">${CONTACT_SVGS.external}</span>`;
    html += '</a>';
  }
  if (resumeHref) {
    html += `<a href="${escapeHtml(resumeHref)}" target="_blank" rel="noopener noreferrer" class="ios-row ios-row-interactive">`;
    html += '<span class="ios-row-main">';
    html += '<span class="ios-row-label">resume</span>';
    html += '<span class="ios-row-value">Shubhan_ML_Resume.pdf</span>';
    html += '</span>';
    html += `<span class="ios-row-chevron">${CONTACT_SVGS.external}</span>`;
    html += '</a>';
  }
  html += '</div>';

  html += '<div class="ios-card">';
  html += '<div class="ios-row"><span class="ios-row-main">';
  html += '<span class="ios-row-label">school</span>';
  html += '<span class="ios-row-value ios-row-value-wrap">University of Illinois Urbana-Champaign</span>';
  html += '</span></div>';
  html += '<div class="ios-row"><span class="ios-row-main">';
  html += '<span class="ios-row-label">role</span>';
  html += '<span class="ios-row-value ios-row-value-wrap">Machine Learning Engineer Intern, Kencor Health</span>';
  html += '</span></div>';
  html += '</div>';

  html += '<span class="sr-only" id="copy-status" role="status" aria-live="polite"></span>';
  html += '</div></div>';

  screenContent.innerHTML = html;

  const backBtn = document.getElementById('contacts-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => navigateTo(STATES.HOME));
  }

  const copyBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');
  if (copyBtn && profile.email) {
    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(profile.email);
        copyBtn.innerHTML = CONTACT_SVGS.check;
        copyBtn.classList.add('copied');
        if (copyStatus) copyStatus.textContent = 'Email copied to clipboard';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.innerHTML = CONTACT_SVGS.copy;
          copyBtn.classList.remove('copied');
          if (copyStatus) copyStatus.textContent = '';
        }, 1800);
      } catch {
        if (copyStatus) copyStatus.textContent = 'Could not copy email';
      }
    });
  }
}

// Render notes
function renderNotes() {
  const screenContent = getScreenContent();
  if (!screenContent) return;

  let html = '<div class="view notes-view">';
  html += '<div class="notes-topbar">';
  html += '<button type="button" class="notes-back-btn" id="notes-back" aria-label="Return home">';
  html += '<span aria-hidden="true">‹</span><span>Home</span>';
  html += '</button>';
  html += '<span class="notes-topbar-label">Notes</span>';
  html += '</div>';

  html += '<div class="notes-scroll">';
  html += '<p class="notes-meta">Pinned · About Me</p>';
  html += '<h1 class="notes-title">Hey, I\'m Shubhan</h1>';
  html += '<div class="notes-body">';
  html += '<p>I\'m a Statistics &amp; Computer Science student at the University of Illinois, focused on machine learning and software engineering.</p>';

  html += '<div class="notes-section">';
  html += '<h2 class="notes-section-label">Currently</h2>';
  html += '<ul class="notes-checklist">';
  html += '<li><span class="notes-bullet" aria-hidden="true"></span><span>B.S. Stats &amp; CS at UIUC<span class="notes-sub">Minors in Data Science &amp; Informatics</span></span></li>';
  html += '<li><span class="notes-bullet" aria-hidden="true"></span><span>Machine Learning Engineer Intern<span class="notes-sub">Kencor Health</span></span></li>';
  html += '<li><span class="notes-bullet" aria-hidden="true"></span><span>Marketing<span class="notes-sub">ACM at UIUC</span></span></li>';
  html += '</ul>';
  html += '</div>';

  html += '<div class="notes-section">';
  html += '<h2 class="notes-section-label">Interests</h2>';
  html += '<div class="notes-pills">';
  ['Machine Learning', 'Software', 'Graphic Design', 'Music', 'Travel'].forEach(item => {
    html += `<span class="notes-pill">${escapeHtml(item)}</span>`;
  });
  html += '</div>';
  html += '</div>';

  html += '<p class="notes-closing">Browse the folders on the home screen for my projects, or tap the other apps to see my design work, music, and places I\'ve visited.</p>';
  html += '</div>';
  html += '</div>';

  html += '<div class="notes-footer" aria-hidden="true">1 Note</div>';
  html += '</div>';

  screenContent.innerHTML = html;

  const backBtn = document.getElementById('notes-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => navigateTo(STATES.HOME));
  }
}

// Swipe-up gesture handler
function setupSwipeGesture() {
  const homeBar = document.getElementById('home-bar');
  if (!homeBar) return;

  let startY = 0;
  let isSwiping = false;

  homeBar.addEventListener('click', () => navigateTo(STATES.HOME, {}, { queueIfAnimating: true }));

  homeBar.addEventListener('mousedown', (e) => {
    startY = e.clientY;
    isSwiping = true;
  });

  document.addEventListener('mousemove', (e) => {
    if (!isSwiping) return;
    const deltaY = startY - e.clientY;
    if (deltaY > 50 && currentState !== STATES.LOCK && currentState !== STATES.HOME) {
      isSwiping = false;
      navigateTo(STATES.HOME);
    }
  });

  document.addEventListener('mouseup', () => {
    isSwiping = false;
  });

  // Touch events (listen on document for move/end so dragging past the thin bar works)
  homeBar.addEventListener('touchstart', (e) => {
    if (homeBar.disabled || !e.touches[0]) return;
    startY = e.touches[0].clientY;
    isSwiping = true;
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!isSwiping || !e.touches[0]) return;
    const deltaY = startY - e.touches[0].clientY;
    if (deltaY > 50 && currentState !== STATES.LOCK && currentState !== STATES.HOME) {
      isSwiping = false;
      navigateTo(STATES.HOME);
    }
  }, { passive: true });

  document.addEventListener('touchend', () => {
    isSwiping = false;
  });
}

// Keyboard support
function returnFromProjectDetail() {
  if (isAnimating) {
    pendingAction = returnFromProjectDetail;
    return;
  }
  if (history.state?.fromFolder && history.state.fromFolder === folderContext?.folder) {
    history.back();
  } else {
    navigateTo(STATES.FOLDER);
  }
}

function setupKeyboardNavigation() {
  const root = document.documentElement;
  root.classList.add('pointer-navigation');
  document.addEventListener('pointerdown', () => root.classList.add('pointer-navigation'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      root.classList.remove('pointer-navigation');
      if (!e.shiftKey && homeFocusSelector && document.activeElement.matches('.home-screen')) {
        const launcher = document.activeElement.querySelector(homeFocusSelector);
        if (launcher) {
          e.preventDefault();
          launcher.focus();
        }
      }
    }
    if (e.key === 'Escape' && currentState && currentState !== STATES.LOCK && currentState !== STATES.HOME) {
      if (currentState === STATES.PROJECT_DETAIL && folderContext?.projects?.some(p => p.id === currentProject?.id)) {
        returnFromProjectDetail();
      } else {
        navigateTo(STATES.HOME, {}, { queueIfAnimating: true });
      }
    }
  });
}

function setupHistoryNavigation() {
  window.addEventListener('popstate', () => {
    if (!window.APP_DATA) return;
    isHandlingPopState = true;
    try {
      if (!restoreHashView(location.hash)) {
        const screenContent = getScreenContent();
        disposeActiveVideo(screenContent);
        renderLockScreen();
        screenContent.querySelector('.unlock-hint')?.focus();
      }
    } finally {
      isHandlingPopState = false;
    }
  });
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  fitPhoneToViewport();
  window.addEventListener('resize', fitPhoneToViewport);
  setupSwipeGesture();
  setupKeyboardNavigation();
  setupHistoryNavigation();
  init();
});
