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

let notesFontLoaded = false;

function loadNotesFont() {
  if (notesFontLoaded) return;
  notesFontLoaded = true;
  const preconnect1 = document.createElement('link');
  preconnect1.rel = 'preconnect';
  preconnect1.href = 'https://fonts.googleapis.com';
  const preconnect2 = document.createElement('link');
  preconnect2.rel = 'preconnect';
  preconnect2.href = 'https://fonts.gstatic.com';
  preconnect2.crossOrigin = 'anonymous';
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = 'https://fonts.googleapis.com/css2?family=Cause:wght@400;600;700&display=swap';
  document.head.append(preconnect1, preconnect2, sheet);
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

  const source = VIDEO_SOURCES[appId];
  if (source) {
    const poster = VIDEO_POSTERS[appId];
    const posterAttr = poster ? ` poster="${escapeHtml(poster)}"` : '';
    screenContent.innerHTML = `
      <div class="view video-view">
        <div class="video-loading" id="video-loading" role="status" aria-live="polite">Loading video…</div>
        <video id="app-video" src="${escapeHtml(source)}"${posterAttr} playsinline preload="auto"></video>
        <button type="button" class="video-return-btn" id="video-return-btn" hidden>Return home</button>
        <button type="button" class="video-error" id="video-error" hidden>Unable to play this video. Return home.</button>
      </div>
    `;

    const video = document.getElementById('app-video');
    const loading = document.getElementById('video-loading');
    const returnBtn = document.getElementById('video-return-btn');
    const errorMessage = document.getElementById('video-error');
    const returnHome = () => navigateTo(STATES.HOME);
    const hideLoading = () => { loading.hidden = true; };

    video.addEventListener('click', returnHome);
    video.addEventListener('ended', returnHome);
    video.addEventListener('canplay', hideLoading, { once: true });
    video.addEventListener('playing', hideLoading, { once: true });
    returnBtn.addEventListener('click', returnHome);
    errorMessage.addEventListener('click', returnHome);
    video.addEventListener('error', () => {
      hideLoading();
      video.hidden = true;
      returnBtn.hidden = true;
      errorMessage.hidden = false;
    });
    video.play().catch(() => {
      // Keep native controls and an explicit return button when autoplay is blocked.
      hideLoading();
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

  let html = '<div class="view project-detail">';
  html += '<div class="detail-header">';
  html += '<button type="button" class="back-button" id="contacts-back" aria-label="Return home">←</button>';
  html += '<div class="detail-icon detail-icon-light"><img src="assets/icons/contacts.webp" class="detail-icon-img" alt="Contacts"/></div>';
  html += '<div class="detail-header-title">Contacts</div>';
  html += '</div>';
  html += '<div class="detail-content">';
  html += `<h1 class="detail-title">${escapeHtml(profile.name)}</h1>`;
  html += `<p class="detail-description">${escapeHtml(profile.tagline)}</p>`;
  html += '<div class="contact-buttons">';
  if (email) html += `<a href="${escapeHtml(email)}" class="action-btn contact-btn contact-btn-email">📧 Email</a>`;
  if (github) html += `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer" class="action-btn contact-btn contact-btn-github">🐙 GitHub</a>`;
  if (linkedin) html += `<a href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer" class="action-btn contact-btn contact-btn-linkedin">💼 LinkedIn</a>`;
  if (resumeHref) html += `<a href="${escapeHtml(resumeHref)}" target="_blank" rel="noopener noreferrer" class="action-btn contact-btn contact-btn-resume">📄 Resume</a>`;
  html += '</div>';
  html += '</div></div>';

  screenContent.innerHTML = html;

  const backBtn = document.getElementById('contacts-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => navigateTo(STATES.HOME));
  }
}

// Render notes
function renderNotes() {
  const screenContent = getScreenContent();
  if (!screenContent) return;

  loadNotesFont();

  let html = '<div class="view project-detail">';
  html += '<div class="detail-header">';
  html += '<button type="button" class="back-button" id="notes-back" aria-label="Return home">←</button>';
  html += '<div class="detail-icon detail-icon-light"><img src="assets/icons/notes.svg" class="detail-icon-img" alt="Notes"/></div>';
  html += '<h1 class="detail-header-title">Notes</h1>';
  html += '</div>';
  html += '<div class="detail-content">';
  html += '<div class="notes-body">';
  html += '<p>Hi! I\'m Shubhan, a Statistics &amp; Computer Science student at the University of Illinois, and currently a Machine Learning / Java Engineering Intern for Kencor Health.</p>';
  html += '<p>I\'m interested in machine learning and software, but I also enjoy graphic design, listening to music, and more!</p>';
  html += '<p>Feel free to check out my work above or any of the other folders. Each folder represents a category of projects I\'ve worked on. I also have other apps that are more about me, so have fun exploring those! You will see things about my marketing work for ACM at UIUC, the music I listen to, the places I visit, and more!</p>';
  html += '</div>';
  html += '</div></div>';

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
