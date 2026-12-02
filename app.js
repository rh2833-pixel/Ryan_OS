/* =========================================================
   GG4 Web OS — Core Kernel, Window Manager, Apps & Updater
   Compatible with GitHub Pages, Windows, and CTL NL72 Chromebooks
   ========================================================= */

(() => {
  'use strict';

  const CURRENT_BUILD_VERSION = '2026-12-02.1';
  const STORAGE_KEYS = {
    SETTINGS: 'gg4_settings_v1',
    VFS: 'gg4_vfs_v1',
    GAMES: 'gg4_games_v1',
    RELOADED_VER: 'gg4_reloaded_version'
  };

  /* -------------------- Default Data & Wallpapers -------------------- */
  const WALLPAPERS = [
    {
      id: 'nebula',
      name: 'Sleek Slate',
      css: 'radial-gradient(circle at 20% 20%, #0f172a 0%, #090d16 55%, #030712 100%)'
    },
    {
      id: 'aurora',
      name: 'Cyber Aurora',
      css: 'linear-gradient(135deg, #020617 0%, #0f172a 45%, #1e1b4b 100%)'
    },
    {
      id: 'oceanic',
      name: 'Deep Horizon',
      css: 'linear-gradient(160deg, #042f2e 0%, #0f172a 55%, #020617 100%)'
    },
    {
      id: 'sunset',
      name: 'Dusk Pulse',
      css: 'linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #0f172a 100%)'
    },
    {
      id: 'light-mist',
      name: 'Daylight Mist',
      css: 'linear-gradient(135deg, #e0f2fe 0%, #f1f5f9 50%, #cbd5e1 100%)'
    }
  ];

  const ACCENTS = ['#38bdf8', '#818cf8', '#34d399', '#f472b6', '#fb923c', '#a78bfa'];

  const DEFAULT_GAMES = [
    {
      id: 'game-2048',
      title: '2048 Classic',
      url: 'https://play2048.co/',
      category: 'Puzzle'
    },
    {
      id: 'game-hextris',
      title: 'Hextris (GitHub Pages)',
      url: 'https://hextris.github.io/hextris/',
      category: 'Arcade'
    },
    {
      id: 'game-clumsy',
      title: 'Clumsy Bird (GitHub Pages)',
      url: 'https://ellisonleao.github.io/clumsy-bird/',
      category: 'Arcade'
    }
  ];

  const DEFAULT_VFS = {
    folders: ['Desktop', 'Documents', 'Pictures', 'Media'],
    files: [
      {
        id: 'file-welcome',
        name: 'Welcome_to_GG4.txt',
        folder: 'Desktop',
        type: 'text/plain',
        content:
          'Welcome to GG4 Web OS!\n\n' +
          'Tips for Windows & CTL NL72 Chromebooks:\n' +
          '• Drag and drop local files anywhere onto the desktop to open them.\n' +
          '• Use File Explorer to open local folders or manage your GG4 Drive.\n' +
          '• Unsaved changes in Text Editor automatically pause background updates so you never lose work.\n',
        updatedAt: Date.now()
      },
      {
        id: 'file-notes',
        name: 'Project_Notes.md',
        folder: 'Documents',
        type: 'text/markdown',
        content: '# GG4 School Project\n\n- Hosted statically on GitHub Pages\n- Zero backend dependencies\n- Lightweight & Chromebook-ready\n',
        updatedAt: Date.now()
      }
    ]
  };

  /* -------------------- Application Registry -------------------- */
  const APPS = {
    files: { id: 'files', name: 'Files', icon: '📁', width: 720, height: 460 },
    editor: { id: 'editor', name: 'Text Editor', icon: '📝', width: 640, height: 440 },
    calculator: { id: 'calculator', name: 'Calculator', icon: '🧮', width: 320, height: 430 },
    image: { id: 'image', name: 'Image Viewer', icon: '🖼️', width: 640, height: 460 },
    media: { id: 'media', name: 'Media Player', icon: '🎬', width: 660, height: 460 },
    pdf: { id: 'pdf', name: 'PDF Viewer', icon: '📕', width: 700, height: 500 },
    settings: { id: 'settings', name: 'Settings', icon: '⚙️', width: 560, height: 460 },
    games: { id: 'games', name: 'Games', icon: '🎮', width: 760, height: 500 }
  };

  /* -------------------- OS State -------------------- */
  const state = {
    settings: loadJSON(STORAGE_KEYS.SETTINGS, {
      theme: 'dark',
      accent: '#38bdf8',
      wallpaperId: 'nebula',
      customWallpaperDataUrl: ''
    }),
    vfs: loadJSON(STORAGE_KEYS.VFS, DEFAULT_VFS),
    games: loadJSON(STORAGE_KEYS.GAMES, DEFAULT_GAMES),
    windows: [],
    zCounter: 20,
    windowCounter: 0,
    localImportedFiles: [],
    pendingUpdateVersion: null
  };

  /* -------------------- Utility Helpers -------------------- */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      showToast('Storage quota reached on this device. Export files locally to save.');
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, actionLabel = null, onAction = null) {
    const toast = document.getElementById('system-toast');
    toast.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);

    if (actionLabel && onAction) {
      const btn = document.createElement('button');
      btn.className = 'app-btn primary';
      btn.textContent = actionLabel;
      btn.onclick = () => {
        toast.classList.add('hidden');
        onAction();
      };
      toast.appendChild(btn);
    }

    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    if (!actionLabel) {
      toast._timer = setTimeout(() => toast.classList.add('hidden'), 4200);
    }
  }

  function downloadFileToDevice(filename, contentOrBlob, mimeType = 'text/plain') {
    const blob = contentOrBlob instanceof Blob
      ? contentOrBlob
      : new Blob([contentOrBlob], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* -------------------- Theme & Wallpaper Engine -------------------- */
  function applySettings() {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.style.setProperty('--accent', state.settings.accent);

    const desktop = document.getElementById('desktop');
    if (state.settings.customWallpaperDataUrl) {
      desktop.style.background = `url("${state.settings.customWallpaperDataUrl}") center/cover no-repeat`;
    } else {
      const wp = WALLPAPERS.find((w) => w.id === state.settings.wallpaperId) || WALLPAPERS[0];
      desktop.style.background = wp.css;
    }
  }

  /* -------------------- Boot Sequence -------------------- */
  function runBootSequence() {
    const bootScreen = document.getElementById('boot-screen');
    const bar = document.getElementById('boot-progress-bar');
    const status = document.getElementById('boot-status');
    const skipBtn = document.getElementById('boot-skip-btn');

    let finished = false;
    const finishBoot = () => {
      if (finished) return;
      finished = true;
      bar.style.width = '100%';
      status.textContent = 'Ready';
      bootScreen.classList.add('fade-out');
      setTimeout(() => bootScreen.remove(), 480);
      window.removeEventListener('keydown', finishBoot);
    };

    skipBtn.addEventListener('click', finishBoot);
    bootScreen.addEventListener('click', finishBoot);
    window.addEventListener('keydown', finishBoot);

    const steps = [
      { pct: 30, text: 'Loading GG4 window compositor...' },
      { pct: 68, text: 'Mounting virtual & local file bridges...' },
      { pct: 100, text: 'Welcome to GG4' }
    ];

    steps.forEach((step, i) => {
      setTimeout(() => {
        if (!finished) {
          bar.style.width = `${step.pct}%`;
          status.textContent = step.text;
        }
      }, (i + 1) * 450);
    });

    setTimeout(finishBoot, 1750);
  }

  /* -------------------- Desktop & Start Menu -------------------- */
  function renderDesktopIcons() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    Object.values(APPS).forEach((app) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-icon';
      btn.innerHTML = `
        <div class="desktop-icon-glyph">${app.icon}</div>
        <div class="desktop-icon-label">${escapeHTML(app.name)}</div>
      `;
      btn.addEventListener('dblclick', () => launchApp(app.id));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') launchApp(app.id);
      });
      container.appendChild(btn);
    });
  }

  function renderStartMenu(filter = '') {
    const grid = document.getElementById('start-apps-grid');
    grid.innerHTML = '';
    const query = filter.trim().toLowerCase();

    Object.values(APPS)
      .filter((app) => app.name.toLowerCase().includes(query))
      .forEach((app) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'start-app-item';
        btn.innerHTML = `<span>${app.icon}</span><span>${escapeHTML(app.name)}</span>`;
        btn.onclick = () => {
          toggleStartMenu(false);
          launchApp(app.id);
        };
        grid.appendChild(btn);
      });
  }

  function toggleStartMenu(forceState) {
    const menu = document.getElementById('start-menu');
    const btn = document.getElementById('start-btn');
    const shouldOpen = typeof forceState === 'boolean' ? forceState : menu.classList.contains('hidden');

    menu.classList.toggle('hidden', !shouldOpen);
    btn.setAttribute('aria-expanded', String(shouldOpen));
    if (shouldOpen) {
      const search = document.getElementById('start-search');
      search.value = '';
      renderStartMenu('');
      search.focus();
    }
  }

  /* -------------------- Clock & Chromebook Status -------------------- */
  function initSystemTray() {
    const timeEl = document.getElementById('clock-time');
    const dateEl = document.getElementById('clock-date');
    const netEl = document.getElementById('tray-net');
    const batEl = document.getElementById('tray-battery');

    const updateClock = () => {
      const now = new Date();
      timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      dateEl.textContent = now.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' });
    };
    updateClock();
    setInterval(updateClock, 1000);

    const updateNet = () => {
      netEl.textContent = navigator.onLine ? '● Online' : '○ Offline';
      netEl.style.color = navigator.onLine ? 'var(--success)' : 'var(--warning)';
    };
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);

    if ('getBattery' in navigator) {
      navigator.getBattery().then((bat) => {
        const updateBat = () => {
          const pct = Math.round(bat.level * 100);
          batEl.textContent = `${bat.charging ? '⚡' : '🔋'} ${pct}%`;
        };
        updateBat();
        bat.addEventListener('levelchange', updateBat);
        bat.addEventListener('chargingchange', updateBat);
      }).catch(() => {});
    }
  }

  /* -------------------- Window Manager -------------------- */
  function launchApp(appId, payload = null) {
    const app = APPS[appId];
    if (!app) return null;

    state.windowCounter += 1;
    const winId = `win-${appId}-${state.windowCounter}`;
    const offset = (state.windows.length % 7) * 26;

    const maxW = Math.max(300, window.innerWidth - 40);
    const maxH = Math.max(240, window.innerHeight - 76);
    const width = Math.min(app.width, maxW);
    const height = Math.min(app.height, maxH);
    const left = Math.min(80 + offset, Math.max(10, window.innerWidth - width - 16));
    const top = Math.min(34 + offset, Math.max(10, window.innerHeight - height - 60));

    const winEl = document.createElement('section');
    winEl.className = 'os-window focused';
    winEl.id = winId;
    winEl.style.width = `${width}px`;
    winEl.style.height = `${height}px`;
    winEl.style.left = `${left}px`;
    winEl.style.top = `${top}px`;
    winEl.style.zIndex = ++state.zCounter;

    winEl.innerHTML = `
      <div class="window-header">
        <div class="window-title-group">
          <span>${app.icon}</span>
          <span class="window-title-text">${escapeHTML(app.name)}</span>
        </div>
        <div class="window-controls">
          <button type="button" class="win-ctrl-btn min" title="Minimize" aria-label="Minimize">—</button>
          <button type="button" class="win-ctrl-btn max" title="Maximize" aria-label="Maximize">□</button>
          <button type="button" class="win-ctrl-btn close" title="Close" aria-label="Close">✕</button>
        </div>
      </div>
      <div class="window-body"></div>
      <div class="resize-handle resize-n" data-dir="n"></div>
      <div class="resize-handle resize-s" data-dir="s"></div>
      <div class="resize-handle resize-e" data-dir="e"></div>
      <div class="resize-handle resize-w" data-dir="w"></div>
      <div class="resize-handle resize-nw" data-dir="nw"></div>
      <div class="resize-handle resize-ne" data-dir="ne"></div>
      <div class="resize-handle resize-sw" data-dir="sw"></div>
      <div class="resize-handle resize-se" data-dir="se"></div>
    `;

    const winObj = {
      id: winId,
      appId,
      title: app.name,
      el: winEl,
      minimized: false,
      maximized: false,
      hasUnsavedChanges: false,
      cleanup: null
    };

    state.windows.push(winObj);
    document.getElementById('window-container').appendChild(winEl);

    bindWindowInteractions(winObj);
    focusWindow(winId);
    renderAppContent(winObj, payload);
    renderTaskbar();
    return winObj;
  }

  function focusWindow(winId) {
    state.windows.forEach((w) => {
      const isTarget = w.id === winId;
      w.el.classList.toggle('focused', isTarget);
      if (isTarget) {
        w.minimized = false;
        w.el.classList.remove('minimized');
        w.el.style.zIndex = ++state.zCounter;
      }
    });
    renderTaskbar();
  }

  function minimizeWindow(winId) {
    const w = state.windows.find((item) => item.id === winId);
    if (!w) return;
    w.minimized = true;
    w.el.classList.add('minimized');
    w.el.classList.remove('focused');
    renderTaskbar();
  }

  function toggleMaximizeWindow(winId) {
    const w = state.windows.find((item) => item.id === winId);
    if (!w) return;
    w.maximized = !w.maximized;
    w.el.classList.toggle('maximized', w.maximized);
    focusWindow(winId);
  }

  function closeWindow(winId, force = false) {
    const idx = state.windows.findIndex((item) => item.id === winId);
    if (idx === -1) return;
    const w = state.windows[idx];

    if (!force && w.hasUnsavedChanges) {
      const ok = window.confirm(`"${w.title}" has unsaved changes. Close anyway?`);
      if (!ok) return;
    }

    if (typeof w.cleanup === 'function') w.cleanup();
    w.el.remove();
    state.windows.splice(idx, 1);
    renderTaskbar();
    checkDeferredUpdate();
  }

  function updateWindowTitle(winObj, newTitle) {
    winObj.title = newTitle;
    const label = winObj.el.querySelector('.window-title-text');
    if (label) label.textContent = newTitle;
    renderTaskbar();
  }

  function bindWindowInteractions(winObj) {
    const { el, id } = winObj;
    const header = el.querySelector('.window-header');

    el.addEventListener('pointerdown', () => focusWindow(id));

    header.querySelector('.min').addEventListener('click', (e) => {
      e.stopPropagation();
      minimizeWindow(id);
    });
    header.querySelector('.max').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMaximizeWindow(id);
    });
    header.querySelector('.close').addEventListener('click', (e) => {
      e.stopPropagation();
      closeWindow(id);
    });
    header.addEventListener('dblclick', () => toggleMaximizeWindow(id));

    // Dragging (Pointer Events work seamlessly with mouse & Chromebook touchscreens)
    header.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || winObj.maximized) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origLeft = el.offsetLeft;
      const origTop = el.offsetTop;

      const onMove = (ev) => {
        const nextLeft = Math.max(-el.offsetWidth + 90, Math.min(window.innerWidth - 90, origLeft + (ev.clientX - startX)));
        const nextTop = Math.max(0, Math.min(window.innerHeight - 84, origTop + (ev.clientY - startY)));
        el.style.left = `${nextLeft}px`;
        el.style.top = `${nextTop}px`;
      };

      const onUp = (ev) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (ev.clientY <= 4) {
          toggleMaximizeWindow(id);
        } else if (ev.clientX <= 6) {
          el.style.left = '0px';
          el.style.top = '0px';
          el.style.width = `${Math.floor(window.innerWidth / 2)}px`;
          el.style.height = `${window.innerHeight - 46}px`;
        } else if (ev.clientX >= window.innerWidth - 6) {
          const half = Math.floor(window.innerWidth / 2);
          el.style.left = `${half}px`;
          el.style.top = '0px';
          el.style.width = `${window.innerWidth - half}px`;
          el.style.height = `${window.innerHeight - 46}px`;
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    // 8-Directional Resizing
    el.querySelectorAll('.resize-handle').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (winObj.maximized) return;
        e.stopPropagation();
        const dir = handle.dataset.dir;
        const startX = e.clientX;
        const startY = e.clientY;
        const rect = {
          left: el.offsetLeft,
          top: el.offsetTop,
          width: el.offsetWidth,
          height: el.offsetHeight
        };

        const onResize = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;

          if (dir.includes('e')) {
            el.style.width = `${Math.max(280, rect.width + dx)}px`;
          }
          if (dir.includes('s')) {
            el.style.height = `${Math.max(200, rect.height + dy)}px`;
          }
          if (dir.includes('w')) {
            const newW = Math.max(280, rect.width - dx);
            el.style.left = `${rect.left + (rect.width - newW)}px`;
            el.style.width = `${newW}px`;
          }
          if (dir.includes('n')) {
            const newH = Math.max(200, rect.height - dy);
            const newTop = Math.max(0, rect.top + (rect.height - newH));
            el.style.top = `${newTop}px`;
            el.style.height = `${newH}px`;
          }
        };

        const stopResize = () => {
          window.removeEventListener('pointermove', onResize);
          window.removeEventListener('pointerup', stopResize);
        };

        window.addEventListener('pointermove', onResize);
        window.addEventListener('pointerup', stopResize);
      });
    });
  }

  function renderTaskbar() {
    const bar = document.getElementById('taskbar-windows');
    bar.innerHTML = '';

    state.windows.forEach((w) => {
      const app = APPS[w.appId];
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `taskbar-tab ${!w.minimized && w.el.classList.contains('focused') ? 'active' : ''}`;
      tab.innerHTML = `<span>${app.icon}</span><span>${escapeHTML(w.title)}</span>`;
      tab.onclick = () => {
        if (w.minimized) {
          focusWindow(w.id);
        } else if (w.el.classList.contains('focused')) {
          minimizeWindow(w.id);
        } else {
          focusWindow(w.id);
        }
      };
      bar.appendChild(tab);
    });
  }

  /* -------------------- Local File & Folder Router -------------------- */
  function handleIncomingLocalFiles(fileList, targetFolder = null) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const entry = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        relativePath: file.webkitRelativePath || file.name,
        type: file.type || guessMimeType(file.name),
        size: file.size,
        fileObj: file,
        objectUrl: url
      };
      state.localImportedFiles.push(entry);
    });

    if (files.length === 1 && !targetFolder) {
      openLocalFileEntry(state.localImportedFiles[state.localImportedFiles.length - 1]);
    } else {
      showToast(`Imported ${files.length} local item(s) into Local Session.`);
      document.dispatchEvent(new CustomEvent('gg4:vfs-updated'));
    }
  }

  function guessMimeType(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) return `audio/${ext}`;
    if (['mp4', 'webm', 'mov'].includes(ext)) return `video/${ext}`;
    if (ext === 'pdf') return 'application/pdf';
    return 'text/plain';
  }

  function openLocalFileEntry(entry) {
    const mime = entry.type;
    if (mime.startsWith('image/')) {
      launchApp('image', { name: entry.name, src: entry.objectUrl });
    } else if (mime.startsWith('audio/') || mime.startsWith('video/')) {
      launchApp('media', { name: entry.name, src: entry.objectUrl, mime });
    } else if (mime === 'application/pdf' || entry.name.toLowerCase().endsWith('.pdf')) {
      launchApp('pdf', { name: entry.name, src: entry.objectUrl, blob: entry.fileObj });
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        launchApp('editor', {
          name: entry.name,
          content: String(reader.result || ''),
          isLocalFile: true
        });
      };
      reader.readAsText(entry.fileObj);
    }
  }

  /* =========================================================
     APPLICATIONS IMPLEMENTATION
     ========================================================= */
  function renderAppContent(winObj, payload) {
    const body = winObj.el.querySelector('.window-body');
    switch (winObj.appId) {
      case 'files':
        return renderFilesApp(winObj, body);
      case 'editor':
        return renderEditorApp(winObj, body, payload);
      case 'calculator':
        return renderCalculatorApp(winObj, body);
      case 'image':
        return renderImageViewerApp(winObj, body, payload);
      case 'media':
        return renderMediaPlayerApp(winObj, body, payload);
      case 'pdf':
        return renderPdfViewerApp(winObj, body, payload);
      case 'settings':
        return renderSettingsApp(winObj, body);
      case 'games':
        return renderGamesApp(winObj, body);
    }
  }

  /* 1. Files App */
  function renderFilesApp(winObj, body) {
    let currentLocation = 'Desktop';

    body.innerHTML = `
      <div class="app-toolbar">
        <button type="button" class="app-btn" data-act="open-files">📄 Open Local Files</button>
        <button type="button" class="app-btn" data-act="open-folder">📂 Open Local Folder</button>
        <button type="button" class="app-btn" data-act="new-txt">➕ New Text File</button>
        <span style="margin-left:auto;font-size:0.75rem;color:var(--text-secondary);" data-role="path"></span>
      </div>
      <div class="explorer-layout">
        <aside class="explorer-sidebar" data-role="sidebar"></aside>
        <div class="explorer-main" data-role="grid"></div>
      </div>
      <div class="app-statusbar">
        <span data-role="count">0 items</span>
        <span>Tip: Drag & drop files here or onto Desktop</span>
      </div>
    `;

    const sidebar = body.querySelector('[data-role="sidebar"]');
    const grid = body.querySelector('[data-role="grid"]');
    const pathLabel = body.querySelector('[data-role="path"]');
    const countLabel = body.querySelector('[data-role="count"]');

    const render = () => {
      pathLabel.textContent = currentLocation === '__LOCAL__'
        ? 'Local Device (Session)'
        : `GG4 Drive / ${currentLocation}`;

      sidebar.innerHTML = '';
      [...state.vfs.folders, '__LOCAL__'].forEach((loc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `explorer-nav-btn ${currentLocation === loc ? 'active' : ''}`;
        btn.textContent = loc === '__LOCAL__'
          ? `💻 Local Session (${state.localImportedFiles.length})`
          : `📁 ${loc}`;
        btn.onclick = () => {
          currentLocation = loc;
          render();
        };
        sidebar.appendChild(btn);
      });

      grid.innerHTML = '';
      if (currentLocation === '__LOCAL__') {
        countLabel.textContent = `${state.localImportedFiles.length} local item(s)`;
        if (!state.localImportedFiles.length) {
          grid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-secondary);font-size:0.84rem;">No local files loaded yet. Click <b>Open Local Files</b>, <b>Open Local Folder</b>, or drag & drop files here.</div>`;
          return;
        }
        state.localImportedFiles.forEach((entry) => {
          const card = document.createElement('div');
          card.className = 'file-card';
          card.innerHTML = `
            <div class="file-card-icon">${getFileEmoji(entry.type, entry.name)}</div>
            <div class="file-card-name">${escapeHTML(entry.relativePath)}</div>
            <div class="file-card-meta">${Math.max(1, Math.round(entry.size / 1024))} KB</div>
          `;
          card.ondblclick = () => openLocalFileEntry(entry);
          grid.appendChild(card);
        });
      } else {
        const files = state.vfs.files.filter((f) => f.folder === currentLocation);
        countLabel.textContent = `${files.length} item(s)`;
        files.forEach((file) => {
          const card = document.createElement('div');
          card.className = 'file-card';
          card.innerHTML = `
            <div class="file-card-icon">${getFileEmoji(file.type, file.name)}</div>
            <div class="file-card-name">${escapeHTML(file.name)}</div>
            <div class="file-card-meta">GG4 Drive</div>
          `;
          card.ondblclick = () => {
            if (file.dataUrl && file.type.startsWith('image/')) {
              launchApp('image', { name: file.name, src: file.dataUrl });
            } else {
              launchApp('editor', { fileId: file.id, name: file.name, content: file.content || '' });
            }
          };
          card.oncontextmenu = (e) => {
            e.preventDefault();
            if (confirm(`Delete "${file.name}" from GG4 Drive?`)) {
              state.vfs.files = state.vfs.files.filter((x) => x.id !== file.id);
              saveJSON(STORAGE_KEYS.VFS, state.vfs);
              render();
            }
          };
          grid.appendChild(card);
        });
      }
    };

    body.querySelector('[data-act="open-files"]').onclick = () => {
      document.getElementById('global-file-input').click();
      currentLocation = '__LOCAL__';
    };

    body.querySelector('[data-act="open-folder"]').onclick = () => {
      const folderInput = document.getElementById('global-folder-input');
      folderInput.click();
      currentLocation = '__LOCAL__';
    };

    body.querySelector('[data-act="new-txt"]').onclick = () => {
      const targetFolder = currentLocation === '__LOCAL__' ? 'Documents' : currentLocation;
      launchApp('editor', { folder: targetFolder, name: 'Untitled.txt', content: '' });
    };

    const onUpdate = () => render();
    document.addEventListener('gg4:vfs-updated', onUpdate);
    winObj.cleanup = () => document.removeEventListener('gg4:vfs-updated', onUpdate);

    render();
  }

  function getFileEmoji(type = '', name = '') {
    const lower = name.toLowerCase();
    if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/.test(lower)) return '🖼️';
    if (type.startsWith('audio/') || /\.(mp3|wav|ogg)$/.test(lower)) return '🎵';
    if (type.startsWith('video/') || /\.(mp4|webm|mov)$/.test(lower)) return '🎬';
    if (type === 'application/pdf' || lower.endsWith('.pdf')) return '📕';
    return '📄';
  }

  /* 2. Text Editor App */
  function renderEditorApp(winObj, body, payload = {}) {
    let fileId = payload?.fileId || null;
    let fileName = payload?.name || 'Untitled.txt';
    let folder = payload?.folder || 'Documents';

    body.innerHTML = `
      <div class="app-toolbar">
        <button type="button" class="app-btn" data-act="new">New</button>
        <button type="button" class="app-btn" data-act="open">Open Local</button>
        <button type="button" class="app-btn primary" data-act="save">Save to GG4</button>
        <button type="button" class="app-btn" data-act="download">Download .txt</button>
      </div>
      <textarea class="editor-textarea" spellcheck="true" placeholder="Start typing..."></textarea>
      <div class="app-statusbar">
        <span data-role="stats">0 chars | 0 words</span>
        <span data-role="dirty">Saved</span>
      </div>
    `;

    const textarea = body.querySelector('.editor-textarea');
    const statsEl = body.querySelector('[data-role="stats"]');
    const dirtyEl = body.querySelector('[data-role="dirty"]');

    textarea.value = payload?.content || '';
    updateWindowTitle(winObj, `${fileName} — Text Editor`);

    const updateStats = () => {
      const text = textarea.value;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      statsEl.textContent = `${text.length} chars | ${words} words`;
    };

    const setDirty = (dirty) => {
      winObj.hasUnsavedChanges = dirty;
      dirtyEl.textContent = dirty ? '● Unsaved changes (auto-reload paused)' : 'Saved';
      dirtyEl.style.color = dirty ? 'var(--warning)' : 'var(--text-secondary)';
      updateWindowTitle(winObj, `${dirty ? '● ' : ''}${fileName} — Text Editor`);
      if (!dirty) checkDeferredUpdate();
    };

    textarea.addEventListener('input', () => {
      updateStats();
      if (!winObj.hasUnsavedChanges) setDirty(true);
    });

    body.querySelector('[data-act="new"]').onclick = () => {
      if (winObj.hasUnsavedChanges && !confirm('Discard unsaved changes?')) return;
      fileId = null;
      fileName = 'Untitled.txt';
      textarea.value = '';
      updateStats();
      setDirty(false);
    };

    body.querySelector('[data-act="open"]').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.txt,.md,.js,.html,.css,.json,.csv,text/*';
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          fileId = null;
          fileName = f.name;
          textarea.value = String(reader.result || '');
          updateStats();
          setDirty(false);
        };
        reader.readAsText(f);
      };
      input.click();
    };

    body.querySelector('[data-act="save"]').onclick = () => {
      const chosenName = prompt('Save file name in GG4 Drive:', fileName);
      if (!chosenName) return;
      fileName = chosenName.trim();

      if (fileId) {
        const existing = state.vfs.files.find((f) => f.id === fileId);
        if (existing) {
          existing.name = fileName;
          existing.content = textarea.value;
          existing.updatedAt = Date.now();
        }
      } else {
        fileId = `file-${Date.now()}`;
        state.vfs.files.push({
          id: fileId,
          name: fileName,
          folder,
          type: 'text/plain',
          content: textarea.value,
          updatedAt: Date.now()
        });
      }
      saveJSON(STORAGE_KEYS.VFS, state.vfs);
      document.dispatchEvent(new CustomEvent('gg4:vfs-updated'));
      setDirty(false);
      showToast(`Saved "${fileName}" to GG4 Drive.`);
    };

    body.querySelector('[data-act="download"]').onclick = () => {
      downloadFileToDevice(fileName, textarea.value, 'text/plain;charset=utf-8');
    };

    updateStats();
  }

  /* 3. Calculator App */
  function renderCalculatorApp(winObj, body) {
    let expr = '';
    let current = '0';

    body.innerHTML = `
      <div class="calc-wrap">
        <div class="calc-display">
          <div class="calc-history" data-role="hist"></div>
          <div class="calc-current" data-role="curr">0</div>
        </div>
        <div class="calc-grid">
          <button type="button" class="calc-key op" data-k="C">C</button>
          <button type="button" class="calc-key op" data-k="⌫">⌫</button>
          <button type="button" class="calc-key op" data-k="%">%</button>
          <button type="button" class="calc-key op" data-k="/">÷</button>
          <button type="button" class="calc-key" data-k="7">7</button>
          <button type="button" class="calc-key" data-k="8">8</button>
          <button type="button" class="calc-key" data-k="9">9</button>
          <button type="button" class="calc-key op" data-k="*">×</button>
          <button type="button" class="calc-key" data-k="4">4</button>
          <button type="button" class="calc-key" data-k="5">5</button>
          <button type="button" class="calc-key" data-k="6">6</button>
          <button type="button" class="calc-key op" data-k="-">−</button>
          <button type="button" class="calc-key" data-k="1">1</button>
          <button type="button" class="calc-key" data-k="2">2</button>
          <button type="button" class="calc-key" data-k="3">3</button>
          <button type="button" class="calc-key op" data-k="+">+</button>
          <button type="button" class="calc-key" data-k="±">±</button>
          <button type="button" class="calc-key" data-k="0">0</button>
          <button type="button" class="calc-key" data-k=".">.</button>
          <button type="button" class="calc-key eq" data-k="=">=</button>
        </div>
      </div>
    `;

    const histEl = body.querySelector('[data-role="hist"]');
    const currEl = body.querySelector('[data-role="curr"]');

    const safeEvaluate = (raw) => {
      const sanitized = raw.replace(/[^0-9+\-*/.%() ]/g, '');
      if (!sanitized) return '0';
      const tokens = sanitized.match(/(\d+\.?\d*|\.\d+|[+\-*/%()])/g);
      if (!tokens) return 'Error';
      try {
        const fn = new Function(`"use strict"; return (${tokens.join('')});`);
        const val = fn();
        if (!Number.isFinite(val)) return 'Error';
        return String(Math.round(val * 1e10) / 1e10);
      } catch {
        return 'Error';
      }
    };

    const press = (k) => {
      if (k === 'C') {
        expr = '';
        current = '0';
      } else if (k === '⌫') {
        expr = expr.slice(0, -1);
        current = expr || '0';
      } else if (k === '±') {
        if (current !== '0' && current !== 'Error') {
          expr = current.startsWith('-') ? current.slice(1) : `-${current}`;
          current = expr;
        }
      } else if (k === '=') {
        if (!expr) return;
        histEl.textContent = `${expr} =`;
        current = safeEvaluate(expr);
        expr = current === 'Error' ? '' : current;
      } else {
        if (current === 'Error') expr = '';
        expr += k;
        current = expr;
      }
      currEl.textContent = current;
      if (k !== '=') histEl.textContent = expr;
    };

    body.querySelectorAll('.calc-key').forEach((btn) => {
      btn.onclick = () => press(btn.dataset.k);
    });
  }

  /* 4. Image Viewer App */
  function renderImageViewerApp(winObj, body, payload = {}) {
    let scale = 1;
    let rotation = 0;

    body.innerHTML = `
      <div class="app-toolbar">
        <button type="button" class="app-btn" data-act="open">🖼️ Open Image</button>
        <button type="button" class="app-btn" data-act="zoom-in">➕ Zoom In</button>
        <button type="button" class="app-btn" data-act="zoom-out">➖ Zoom Out</button>
        <button type="button" class="app-btn" data-act="rotate">↻ Rotate 90°</button>
        <button type="button" class="app-btn" data-act="reset">Reset</button>
      </div>
      <div class="viewer-stage">
        <img alt="Preview" class="hidden" />
        <div data-role="empty" style="color:var(--text-secondary);font-size:0.85rem;">Open a local image or drop one onto GG4.</div>
      </div>
    `;

    const img = body.querySelector('img');
    const empty = body.querySelector('[data-role="empty"]');

    const applyTransform = () => {
      img.style.transform = `scale(${scale}) rotate(${rotation}deg)`;
    };

    const loadSrc = (src, name) => {
      img.src = src;
      img.classList.remove('hidden');
      empty.classList.add('hidden');
      scale = 1;
      rotation = 0;
      applyTransform();
      if (name) updateWindowTitle(winObj, `${name} — Image Viewer`);
    };

    if (payload?.src) loadSrc(payload.src, payload.name);

    body.querySelector('[data-act="open"]').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const f = input.files?.[0];
        if (f) loadSrc(URL.createObjectURL(f), f.name);
      };
      input.click();
    };

    body.querySelector('[data-act="zoom-in"]').onclick = () => {
      scale = Math.min(4, +(scale + 0.25).toFixed(2));
      applyTransform();
    };
    body.querySelector('[data-act="zoom-out"]').onclick = () => {
      scale = Math.max(0.25, +(scale - 0.25).toFixed(2));
      applyTransform();
    };
    body.querySelector('[data-act="rotate"]').onclick = () => {
      rotation = (rotation + 90) % 360;
      applyTransform();
    };
    body.querySelector('[data-act="reset"]').onclick = () => {
      scale = 1;
      rotation = 0;
      applyTransform();
    };
  }

  /* 5. Media Player App */
  function renderMediaPlayerApp(winObj, body, payload = {}) {
    body.innerHTML = `
      <div class="app-toolbar">
        <button type="button" class="app-btn" data-act="open">🎵 Open Audio / Video</button>
        <label style="font-size:0.78rem;color:var(--text-secondary);margin-left:auto;">
          Speed:
          <select class="app-select" data-role="speed">
            <option value="0.75">0.75x</option>
            <option value="1" selected>1.0x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2.0x</option>
          </select>
        </label>
      </div>
      <div class="viewer-stage" style="flex-direction:column;gap:12px;">
        <video controls class="hidden" style="width:100%;max-height:100%;"></video>
        <div data-role="placeholder" style="color:var(--text-secondary);font-size:0.86rem;text-align:center;">
          Select a local MP3, WAV, OGG, MP4, or WebM file to play.
        </div>
      </div>
    `;

    const video = body.querySelector('video');
    const placeholder = body.querySelector('[data-role="placeholder"]');
    const speedSel = body.querySelector('[data-role="speed"]');

    const loadMedia = (src, name) => {
      video.src = src;
      video.classList.remove('hidden');
      placeholder.classList.add('hidden');
      video.play().catch(() => {});
      if (name) updateWindowTitle(winObj, `${name} — Media Player`);
    };

    if (payload?.src) loadMedia(payload.src, payload.name);

    speedSel.onchange = () => {
      video.playbackRate = Number(speedSel.value);
    };

    body.querySelector('[data-act="open"]').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*,video/*';
      input.onchange = () => {
        const f = input.files?.[0];
        if (f) loadMedia(URL.createObjectURL(f), f.name);
      };
      input.click();
    };

    winObj.cleanup = () => {
      video.pause();
      video.removeAttribute('src');
    };
  }

  /* 6. PDF Viewer App */
  function renderPdfViewerApp(winObj, body, payload = {}) {
    let activeUrl = payload?.src || '';

    body.innerHTML = `
      <div class="app-toolbar">
        <button type="button" class="app-btn" data-act="open">📕 Open PDF</button>
        <button type="button" class="app-btn" data-act="popout">↗ Open in Browser Tab</button>
      </div>
      <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;">
        <iframe class="pdf-frame hidden" title="PDF Document"></iframe>
        <div data-role="empty" style="color:var(--text-secondary);font-size:0.85rem;padding:16px;text-align:center;">
          Choose a local PDF document to view it using your browser's built-in PDF engine.
        </div>
      </div>
    `;

    const frame = body.querySelector('.pdf-frame');
    const empty = body.querySelector('[data-role="empty"]');

    const loadPdf = (url, name) => {
      activeUrl = url;
      frame.src = url;
      frame.classList.remove('hidden');
      empty.classList.add('hidden');
      if (name) updateWindowTitle(winObj, `${name} — PDF Viewer`);
    };

    if (activeUrl) loadPdf(activeUrl, payload.name);

    body.querySelector('[data-act="open"]').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/pdf,.pdf';
      input.onchange = () => {
        const f = input.files?.[0];
        if (f) loadPdf(URL.createObjectURL(f), f.name);
      };
      input.click();
    };

    body.querySelector('[data-act="popout"]').onclick = () => {
      if (!activeUrl) return showToast('Open a PDF first.');
      window.open(activeUrl, '_blank', 'noopener');
    };
  }

  /* 7. Settings App */
  function renderSettingsApp(winObj, body) {
    body.innerHTML = `
      <div class="settings-body">
        <div class="settings-card">
          <h3>Appearance Mode</h3>
          <div style="display:flex;gap:8px;">
            <button type="button" class="app-btn ${state.settings.theme === 'dark' ? 'primary' : ''}" data-theme-set="dark">🌙 Sleek Dark</button>
            <button type="button" class="app-btn ${state.settings.theme === 'light' ? 'primary' : ''}" data-theme-set="light">☀️ Sleek Light</button>
          </div>
        </div>

        <div class="settings-card">
          <h3>Accent Color</h3>
          <div class="swatch-row" data-role="accents"></div>
        </div>

        <div class="settings-card">
          <h3>Desktop Wallpaper</h3>
          <div class="wallpaper-grid" data-role="wallpapers"></div>
          <div style="display:flex;gap:8px;margin-top:4px;">
            <button type="button" class="app-btn" data-act="upload-wp">🖼️ Custom Wallpaper Image</button>
            <button type="button" class="app-btn" data-act="clear-wp">Reset Wallpaper</button>
          </div>
        </div>

        <div class="settings-card">
          <h3>About GG4 Web OS</h3>
          <div style="font-size:0.8rem;color:var(--text-secondary);line-height:1.5;">
            <div><strong>Build Version:</strong> ${CURRENT_BUILD_VERSION}</div>
            <div><strong>Auto-Update Interval:</strong> Every 45 seconds (cache-bypassed)</div>
            <div><strong>Platform:</strong> Static HTML/CSS/JS (GitHub Pages & Chromebook Ready)</div>
          </div>
        </div>
      </div>
    `;

    const accentRow = body.querySelector('[data-role="accents"]');
    ACCENTS.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch ${state.settings.accent === hex ? 'active' : ''}`;
      btn.style.background = hex;
      btn.onclick = () => {
        state.settings.accent = hex;
        saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
        applySettings();
        renderSettingsApp(winObj, body);
      };
      accentRow.appendChild(btn);
    });

    const wpGrid = body.querySelector('[data-role="wallpapers"]');
    WALLPAPERS.forEach((wp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wallpaper-option ${!state.settings.customWallpaperDataUrl && state.settings.wallpaperId === wp.id ? 'active' : ''}`;
      btn.style.background = wp.css;
      btn.textContent = wp.name;
      btn.onclick = () => {
        state.settings.customWallpaperDataUrl = '';
        state.settings.wallpaperId = wp.id;
        saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
        applySettings();
        renderSettingsApp(winObj, body);
      };
      wpGrid.appendChild(btn);
    });

    body.querySelectorAll('[data-theme-set]').forEach((btn) => {
      btn.onclick = () => {
        state.settings.theme = btn.dataset.themeSet;
        saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
        applySettings();
        renderSettingsApp(winObj, body);
      };
    });

    body.querySelector('[data-act="upload-wp"]').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          state.settings.customWallpaperDataUrl = String(reader.result || '');
          saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
          applySettings();
          renderSettingsApp(winObj, body);
        };
        reader.readAsDataURL(f);
      };
      input.click();
    };

    body.querySelector('[data-act="clear-wp"]').onclick = () => {
      state.settings.customWallpaperDataUrl = '';
      state.settings.wallpaperId = 'nebula';
      saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
      applySettings();
      renderSettingsApp(winObj, body);
    };
  }

  /* 8. Games Launcher App */
  function renderGamesApp(winObj, body) {
    let activeGame = null;

    const renderView = () => {
      if (activeGame) {
        body.innerHTML = `
          <div class="game-frame-wrap">
            <div class="app-toolbar">
              <button type="button" class="app-btn" data-act="back">← Back to Library</button>
              <strong style="font-size:0.83rem;">${escapeHTML(activeGame.title)}</strong>
              <button type="button" class="app-btn" style="margin-left:auto;" data-act="ext">↗ Open in New Tab</button>
            </div>
            <iframe class="game-iframe" src="${escapeHTML(activeGame.url)}" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms" allowfullscreen></iframe>
          </div>
        `;
        body.querySelector('[data-act="back"]').onclick = () => {
          activeGame = null;
          renderView();
        };
        body.querySelector('[data-act="ext"]').onclick = () => {
          window.open(activeGame.url, '_blank', 'noopener');
        };
        return;
      }

      body.innerHTML = `
        <div class="games-layout">
          <form class="app-toolbar" data-role="add-form">
            <input class="app-input" name="title" placeholder="Game Title (e.g. Slope)" required style="width:155px;" />
            <input class="app-input" name="url" type="url" placeholder="https://username.github.io/game/" required style="flex:1;min-width:180px;" />
            <button type="submit" class="app-btn primary">➕ Add Game</button>
          </form>
          <div class="games-grid" data-role="grid"></div>
          <div class="app-statusbar">
            <span>${state.games.length} game(s) saved locally</span>
            <span>If a site blocks embedding, click "New Tab"</span>
          </div>
        </div>
      `;

      const form = body.querySelector('[data-role="add-form"]');
      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const title = String(fd.get('title') || '').trim();
        const url = String(fd.get('url') || '').trim();
        if (!title || !url) return;

        state.games.push({
          id: `game-${Date.now()}`,
          title,
          url,
          category: 'Custom'
        });
        saveJSON(STORAGE_KEYS.GAMES, state.games);
        renderView();
      };

      const grid = body.querySelector('[data-role="grid"]');
      state.games.forEach((game) => {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.innerHTML = `
          <div>
            <div class="game-card-title">🎮 ${escapeHTML(game.title)}</div>
            <div class="game-card-url">${escapeHTML(game.url)}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="app-btn primary" data-act="play" style="flex:1;justify-content:center;">Play</button>
            <button type="button" class="app-btn" data-act="tab" title="Open in New Tab">↗</button>
            <button type="button" class="app-btn danger" data-act="del" title="Remove">✕</button>
          </div>
        `;
        card.querySelector('[data-act="play"]').onclick = () => {
          activeGame = game;
          renderView();
        };
        card.querySelector('[data-act="tab"]').onclick = () => {
          window.open(game.url, '_blank', 'noopener');
        };
        card.querySelector('[data-act="del"]').onclick = () => {
          state.games = state.games.filter((g) => g.id !== game.id);
          saveJSON(STORAGE_KEYS.GAMES, state.games);
          renderView();
        };
        grid.appendChild(card);
      });
    };

    renderView();
  }

  /* =========================================================
     AUTOMATIC VERSION CHECKER (45s Interval, Loop-Safe)
     ========================================================= */
  function hasAnyUnsavedWork() {
    return state.windows.some((w) => w.hasUnsavedChanges);
  }

  function applyCacheBustingToAssets(newVersion) {
    const css = document.getElementById('gg4-stylesheet');
    if (css) css.href = `styles.css?v=${encodeURIComponent(newVersion)}&t=${Date.now()}`;
  }

  function performSafeReload(newVersion) {
    const alreadyReloadedFor = sessionStorage.getItem(STORAGE_KEYS.RELOADED_VER);
    if (alreadyReloadedFor === newVersion) {
      return;
    }

    sessionStorage.setItem(STORAGE_KEYS.RELOADED_VER, newVersion);
    applyCacheBustingToAssets(newVersion);

    const url = new URL(window.location.href);
    url.searchParams.set('v', newVersion);
    url.searchParams.set('t', String(Date.now()));
    window.location.replace(url.toString());
  }

  function checkDeferredUpdate() {
    if (state.pendingUpdateVersion && !hasAnyUnsavedWork()) {
      performSafeReload(state.pendingUpdateVersion);
    }
  }

  async function checkForUpdates() {
    try {
      const response = await fetch(`version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache'
        }
      });
      if (!response.ok) return;

      const data = await response.json();
      const remoteVersion = String(data.version || '').trim();
      if (!remoteVersion || remoteVersion === CURRENT_BUILD_VERSION) return;

      if (sessionStorage.getItem(STORAGE_KEYS.RELOADED_VER) === remoteVersion) return;

      if (hasAnyUnsavedWork()) {
        state.pendingUpdateVersion = remoteVersion;
        showToast(
          `GG4 update (${remoteVersion}) ready. Save your work to reload.`,
          'Reload Now',
          () => performSafeReload(remoteVersion)
        );
      } else {
        performSafeReload(remoteVersion);
      }
    } catch {
      // Silently ignore network errors when offline or running locally
    }
  }

  function startAutoUpdater() {
    if (sessionStorage.getItem(STORAGE_KEYS.RELOADED_VER) === CURRENT_BUILD_VERSION) {
      sessionStorage.removeItem(STORAGE_KEYS.RELOADED_VER);
    }
    setInterval(checkForUpdates, 45000);
  }

  /* -------------------- Global Drag & Drop & Events -------------------- */
  function initGlobalEvents() {
    const startBtn = document.getElementById('start-btn');
    const startMenu = document.getElementById('start-menu');
    const startSearch = document.getElementById('start-search');
    const dropOverlay = document.getElementById('global-drop-overlay');
    const fileInput = document.getElementById('global-file-input');
    const folderInput = document.getElementById('global-folder-input');

    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleStartMenu();
    });

    startSearch.addEventListener('input', () => renderStartMenu(startSearch.value));

    document.addEventListener('click', (e) => {
      if (!startMenu.classList.contains('hidden') && !startMenu.contains(e.target) && e.target !== startBtn) {
        toggleStartMenu(false);
      }
    });

    document.getElementById('start-open-local-btn').onclick = () => {
      toggleStartMenu(false);
      fileInput.click();
    };

    document.getElementById('start-reboot-btn').onclick = () => {
      if (hasAnyUnsavedWork() && !confirm('You have unsaved changes. Restart GG4 anyway?')) return;
      window.location.reload();
    };

    document.getElementById('quick-theme-btn').onclick = () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      saveJSON(STORAGE_KEYS.SETTINGS, state.settings);
      applySettings();
    };

    document.getElementById('show-desktop-btn').onclick = () => {
      state.windows.forEach((w) => minimizeWindow(w.id));
    };

    fileInput.addEventListener('change', () => {
      handleIncomingLocalFiles(fileInput.files);
      fileInput.value = '';
    });

    folderInput.addEventListener('change', () => {
      handleIncomingLocalFiles(folderInput.files, '__LOCAL__');
      folderInput.value = '';
    });

    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        dragCounter += 1;
        dropOverlay.classList.remove('hidden');
      }
    });

    window.addEventListener('dragleave', () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) dropOverlay.classList.add('hidden');
    });

    window.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    });

    window.addEventListener('drop', (e) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        dragCounter = 0;
        dropOverlay.classList.add('hidden');
        handleIncomingLocalFiles(e.dataTransfer.files);
      }
    });
  }

  /* -------------------- Kernel Initialization -------------------- */
  function init() {
    document.getElementById('start-version-label').textContent = `Build ${CURRENT_BUILD_VERSION}`;
    applySettings();
    renderDesktopIcons();
    renderStartMenu();
    initSystemTray();
    initGlobalEvents();
    runBootSequence();
    startAutoUpdater();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
