// Interactive Game Controls Guide Component (GameInputDatabase Architecture)
class GameControlsGuide {
  constructor() {
    this.modal = document.getElementById('controls-guide-modal');
    this.openBtn = document.getElementById('btn-open-controls-guide');
    this.closeBtn = document.getElementById('btn-close-guide-modal');
    this.searchInput = document.getElementById('guide-search-input');
    this.clearSearchBtn = document.getElementById('btn-clear-guide-search');
    this.toggleDropdownBtn = document.getElementById('btn-toggle-game-dropdown');
    this.searchResultsContainer = document.getElementById('guide-search-results');
    this.activeGameTitle = document.getElementById('guide-active-title');
    this.gameCountSpan = document.getElementById('gid-game-count');
    
    this.stage = document.getElementById('gid-stage');
    this.leftCardsContainer = document.getElementById('gid-left-cards');
    this.rightCardsContainer = document.getElementById('gid-right-cards');
    this.linesSvg = document.getElementById('gid-lines-svg');
    this.layoutToggleBtns = document.querySelectorAll('.gid-tab');

    this.currentLayout = 'xbox';
    this.selectedGame = null;
    this.visualizer = null;
    this.resizeDebounceTimer = null;

    // Keys distribution matching GameInputDatabase layout
    this.leftKeys = ['lt', 'lb', 'back', 'dpad_up', 'dpad_left', 'dpad_right', 'dpad_down', 'ls', 'l3'];
    this.rightKeys = ['rt', 'rb', 'start', 'y', 'b', 'x', 'a', 'rs', 'r3'];

    // Default general controller mapping before a specific game is selected
    this.defaultControls = {
      id: 'default',
      name: 'Select a Game',
      controls: {
        lt: 'Aim / Brake',
        rt: 'Fire / Gas',
        lb: 'Secondary / Guard',
        rb: 'Primary / Light Attack',
        a: 'Jump / Accept',
        b: 'Crouch / Cancel',
        x: 'Reload / Use',
        y: 'Switch Weapon / Heavy Attack',
        ls: 'Movement',
        l3: 'Sprint',
        rs: 'Look / Aim',
        r3: 'Melee / Zoom',
        dpad_up: 'Quick Select Up',
        dpad_down: 'Quick Select Down',
        dpad_left: 'Quick Select Left',
        dpad_right: 'Quick Select Right',
        back: 'View / Map',
        start: 'Menu / Pause'
      }
    };

    this.init();
  }

  init() {
    if (!this.modal) return;

    // 1. Initialize standalone visualizer inside guide center container
    const viewContainer = document.getElementById('guide-controller-view');
    if (viewContainer && window.ControllerVisualizer) {
      this.visualizer = new ControllerVisualizer('guide-controller-view');
      this.visualizer.setLayout(this.currentLayout);
    }

    // 2. Bind open / close events
    if (this.openBtn) {
      this.openBtn.addEventListener('click', () => this.open());
      this.openBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.open();
        }
      });
    }

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    // Close on backdrop click (if clicking outside container)
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    // Close on ESC
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.style.display !== 'none') {
        this.close();
      }
    });

    // 3. Bind Layout Switcher (Xbox / PlayStation)
    this.layoutToggleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.setLayout(btn.dataset.layout);
        this.renderControls(this.selectedGame || this.defaultControls);
      });
    });

    // 4. Bind Search Combobox
    if (this.searchInput) {
      // Show full list immediately upon click or focus
      this.searchInput.addEventListener('focus', () => {
        this.showDropdown(this.searchInput.value.trim());
      });
      this.searchInput.addEventListener('click', () => {
        this.showDropdown(this.searchInput.value.trim());
      });

      // Filter as user types
      this.searchInput.addEventListener('input', () => {
        const val = this.searchInput.value.trim();
        if (this.clearSearchBtn) {
          this.clearSearchBtn.style.display = val ? 'flex' : 'none';
        }
        this.showDropdown(val);
      });

      this.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const firstItem = this.searchResultsContainer ? this.searchResultsContainer.querySelector('.guide-result-item') : null;
          if (firstItem) {
            firstItem.click();
          }
        }
      });
    }

    // Toggle dropdown arrow button
    if (this.toggleDropdownBtn) {
      this.toggleDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.searchResultsContainer && this.searchResultsContainer.style.display === 'block') {
          this.hideDropdown();
        } else {
          this.searchInput.focus();
          this.showDropdown(this.searchInput.value.trim());
        }
      });
    }

    // Clear search button
    if (this.clearSearchBtn) {
      this.clearSearchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.searchInput.value = '';
        this.clearSearchBtn.style.display = 'none';
        this.selectedGame = null;
        if (this.activeGameTitle) this.activeGameTitle.textContent = 'Select a Game';
        this.renderControls(this.defaultControls);
        this.showDropdown('');
      });
    }

    // Event delegation on searchResultsContainer for robust instant selection
    if (this.searchResultsContainer) {
      this.searchResultsContainer.addEventListener('mousedown', (e) => {
        const item = e.target.closest('.guide-result-item');
        if (!item) return;
        e.preventDefault();
        e.stopPropagation();
        const gameId = item.dataset.gameId;
        const game = this.activeDropdownMap ? this.activeDropdownMap.get(gameId) : null;
        if (game) {
          this.selectGame(game);
          if (this.searchInput) this.searchInput.value = game.name;
          if (this.clearSearchBtn) this.clearSearchBtn.style.display = 'flex';
          this.hideDropdown();
        }
      });
    }

    // Dismiss search dropdown on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#gid-search-combobox')) {
        this.hideDropdown();
      }
    });

    // 6. Update games counter and banner description
    this.updateGameCountUI();
    const engine = window.gameControlsEngine || window.gameDatabase;
    if (engine && engine.loadPromise) {
      engine.loadPromise.then(() => {
        this.updateGameCountUI();
      });
    }

    // 7. 1-Click Database Sync & Update Setup
    const btnSyncDb = document.getElementById('btn-sync-controls-db');
    const syncLabel = document.getElementById('gid-sync-label');
    const btnDbOptions = document.getElementById('btn-db-options-toggle');
    const dbOptionsMenu = document.getElementById('gid-db-options-menu');
    const fileInput = document.getElementById('gid-db-file-input');
    const btnExport = document.getElementById('btn-export-db-json');
    const btnSetUrl = document.getElementById('btn-set-custom-db-url');
    const btnResetDb = document.getElementById('btn-reset-db-default');

    if (btnSyncDb) {
      btnSyncDb.addEventListener('click', async () => {
        const engine = window.gameControlsEngine || window.gameDatabase;
        if (!engine) return;

        btnSyncDb.classList.add('syncing');
        if (syncLabel) syncLabel.textContent = 'Updating...';
        btnSyncDb.disabled = true;

        const res = await engine.syncFromRemote();
        btnSyncDb.classList.remove('syncing');
        btnSyncDb.disabled = false;

        if (res.success) {
          if (syncLabel) syncLabel.textContent = `✓ ${res.count}+ Updated`;
          this.updateGameCountUI();
          setTimeout(() => { if (syncLabel) syncLabel.textContent = 'Update DB'; }, 3000);
        } else {
          if (syncLabel) syncLabel.textContent = 'Offline (Local DB)';
          setTimeout(() => { if (syncLabel) syncLabel.textContent = 'Update DB'; }, 3000);
          console.info('Database sync status:', res.error);
        }
      });
    }

    if (btnDbOptions && dbOptionsMenu) {
      btnDbOptions.addEventListener('click', (e) => {
        e.stopPropagation();
        dbOptionsMenu.style.display = dbOptionsMenu.style.display === 'flex' ? 'none' : 'flex';
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.gid-db-menu-wrapper')) {
          dbOptionsMenu.style.display = 'none';
        }
      });
    }

    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const engine = window.gameControlsEngine || window.gameDatabase;
        if (!engine) return;
        const json = engine.exportDatabaseJson();
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `game-controls-db-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        if (dbOptionsMenu) dbOptionsMenu.style.display = 'none';
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          const engine = window.gameControlsEngine || window.gameDatabase;
          if (!engine) return;
          const res = engine.importDatabaseJson(evt.target.result);
          if (res.success) {
            this.updateGameCountUI();
            alert(`Controls Database imported successfully! Total games: ${res.count}`);
          } else {
            alert(`Failed to import JSON: ${res.error}`);
          }
          if (dbOptionsMenu) dbOptionsMenu.style.display = 'none';
        };
        reader.readAsText(file);
      });
    }

    if (btnSetUrl) {
      btnSetUrl.addEventListener('click', () => {
        const engine = window.gameControlsEngine || window.gameDatabase;
        if (!engine) return;
        const current = engine.getRemoteUrl();
        const input = prompt('Enter public URL to raw game-controls-db.json:', current);
        if (input !== null) {
          engine.setRemoteUrl(input);
          alert('Database source URL updated. Click "Update DB" anytime to sync.');
        }
        if (dbOptionsMenu) dbOptionsMenu.style.display = 'none';
      });
    }

    if (btnResetDb) {
      btnResetDb.addEventListener('click', () => {
        const engine = window.gameControlsEngine || window.gameDatabase;
        if (!engine) return;
        if (confirm('Reset to bundled controls database?')) {
          localStorage.removeItem('gamepad_tools_synced_db');
          engine.games = window.GAME_CONTROLS_DB;
          this.updateGameCountUI();
          alert('Controls database reset to bundled version.');
        }
        if (dbOptionsMenu) dbOptionsMenu.style.display = 'none';
      });
    }

    // Initial state: default controls, no game selected until user chooses
    this.renderControls(this.defaultControls);
  }

  updateGameCountUI() {
    const engine = window.gameControlsEngine || window.gameDatabase;
    const games = (engine && engine.games) || window.GAME_CONTROLS_DB || [];
    if (this.gameCountSpan) {
      this.gameCountSpan.textContent = `${games.length}+ Games Indexed`;
    }
    const bannerDesc = document.querySelector('.guide-banner-desc');
    if (bannerDesc && games.length > 0) {
      bannerDesc.textContent = `Explore visual button layouts & verified controls for ${games.length}+ PC & console games.`;
    }
  }

  setLayout(layout) {
    this.currentLayout = layout;
    if (this.layoutToggleBtns) {
      this.layoutToggleBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.layout === layout);
      });
    }
    if (this.visualizer) {
      this.visualizer.setLayout(layout);
    }
  }

  open() {
    this.modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    if (this.visualizer) {
      this.visualizer.renderCurrentLayout();
    }
    this.renderControls(this.selectedGame || this.defaultControls);
  }

  close() {
    this.modal.style.display = 'none';
    document.body.style.overflow = '';
    this.hideDropdown();
  }

  showDropdown(query) {
    const engine = window.gameControlsEngine || window.gameDatabase;
    if (!this.searchResultsContainer || !engine) return;

    const q = (query || '').trim();

    if (!q) {
      const allLocal = engine.games || [];
      this.renderDropdownItems(allLocal);
      return;
    }

    const localMatches = engine.search(q);
    this.renderDropdownItems(localMatches);
  }

  renderDropdownItems(localGames) {
    const query = this.searchInput ? this.searchInput.value.trim() : '';

    if (!localGames || localGames.length === 0) {
      this.searchResultsContainer.innerHTML = `
        <div class="guide-no-results">
          <span>No game found matching "${query}".</span>
        </div>
      `;
      this.searchResultsContainer.style.display = 'block';
      return;
    }

    this.searchResultsContainer.innerHTML = '';
    this.activeDropdownMap = new Map();

    const createSelectionHandler = (g) => {
      return (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.selectGame(g);
        if (this.searchInput) this.searchInput.value = g.name;
        if (this.clearSearchBtn) this.clearSearchBtn.style.display = 'flex';
        this.hideDropdown();
      };
    };

    localGames.slice(0, 20).forEach(g => {
      const gKey = g.id || g.name;
      this.activeDropdownMap.set(gKey, g);
      const item = document.createElement('div');
      item.className = 'guide-result-item' + (this.selectedGame && this.selectedGame.id === g.id ? ' active' : '');
      item.dataset.gameId = gKey;
      item.innerHTML = `<div class="guide-result-title">${g.name}</div>`;
      const onSelect = createSelectionHandler(g);
      item.addEventListener('mousedown', onSelect);
      item.addEventListener('click', onSelect);
      this.searchResultsContainer.appendChild(item);
    });

    this.searchResultsContainer.style.display = 'block';
  }

  hideDropdown() {
    if (this.searchResultsContainer) {
      this.searchResultsContainer.style.display = 'none';
    }
  }
  selectGame(game) {
    if (!game) return;
    this.selectedGame = game;

    // Smart layout detection based on platform tag
    const nameLower = (game.name || '').toLowerCase();
    if (nameLower.includes('[ps') || nameLower.includes('playstation')) {
      this.setLayout('playstation');
    } else {
      this.setLayout('xbox');
    }

    if (this.activeGameTitle) this.activeGameTitle.textContent = 'Select a Game';
    this.renderControls(game);
  }

  // Cross D-Pad SVG with active direction highlighted (1:1 with authentic controller guide)
  // Clean, minimalistic cross D-Pad SVG with active direction highlighted
  getDpadSvg(activeDir) {
    const isUp = activeDir === 'up';
    const isDown = activeDir === 'down';
    const isLeft = activeDir === 'left';
    const isRight = activeDir === 'right';

    let activeArm = '';
    if (isUp) {
      activeArm = '<path d="M 7,7 L 7,2 A 1 1 0 0 1 8,1 L 12,1 A 1 1 0 0 1 13,2 L 13,7 Z" fill="#ffffff" />';
    } else if (isDown) {
      activeArm = '<path d="M 7,13 L 7,18 A 1 1 0 0 0 8,19 L 12,19 A 1 1 0 0 0 13,18 L 13,13 Z" fill="#ffffff" />';
    } else if (isLeft) {
      activeArm = '<path d="M 7,7 L 2,7 A 1 1 0 0 0 1,8 L 1,12 A 1 1 0 0 0 2,13 L 7,13 Z" fill="#ffffff" />';
    } else if (isRight) {
      activeArm = '<path d="M 13,7 L 18,7 A 1 1 0 0 1 19,8 L 19,12 A 1 1 0 0 1 18,13 L 13,13 Z" fill="#ffffff" />';
    }

    return `<svg class="gid-dpad-icon" viewBox="0 0 20 20" width="18" height="18" style="display: block;">
      <path d="M 7,2 A 1 1 0 0 1 8,1 L 12,1 A 1 1 0 0 1 13,2 L 13,7 L 18,7 A 1 1 0 0 1 19,8 L 19,12 A 1 1 0 0 1 18,13 L 13,13 L 13,18 A 1 1 0 0 1 12,19 L 8,19 A 1 1 0 0 1 7,18 L 7,13 L 2,13 A 1 1 0 0 1 1,12 L 1,8 A 1 1 0 0 1 2,7 L 7,7 Z" fill="rgba(15, 23, 42, 0.9)" stroke="#64748b" stroke-width="1.2" stroke-linejoin="round" />
      ${activeArm}
    </svg>`;
  }

  getBadgeMarkup(key) {
    const isPS = this.currentLayout === 'playstation';

    // D-Pad cross icons identical to reference image
    if (key === 'dpad_up') return this.getDpadSvg('up');
    if (key === 'dpad_down') return this.getDpadSvg('down');
    if (key === 'dpad_left') return this.getDpadSvg('left');
    if (key === 'dpad_right') return this.getDpadSvg('right');

    if (isPS) {
      switch (key) {
        case 'lt': return 'L2';
        case 'rt': return 'R2';
        case 'lb': return 'L1';
        case 'rb': return 'R1';
        case 'a': return '<svg class="gid-ps-icon" viewBox="0 0 14 14" width="13" height="13"><line x1="2.8" y1="2.8" x2="11.2" y2="11.2" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/><line x1="11.2" y1="2.8" x2="2.8" y2="11.2" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/></svg>';
        case 'b': return '<svg class="gid-ps-icon" viewBox="0 0 14 14" width="13" height="13"><circle cx="7" cy="7" r="4.8" fill="none" stroke="#ef4444" stroke-width="2.2"/></svg>';
        case 'x': return '<svg class="gid-ps-icon" viewBox="0 0 14 14" width="13" height="13"><rect x="2.5" y="2.5" width="9" height="9" rx="1.5" fill="none" stroke="#ec4899" stroke-width="2.2"/></svg>';
        case 'y': return '<svg class="gid-ps-icon" viewBox="0 0 14 14" width="13" height="13"><polygon points="7,2 1.5,12 12.5,12" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linejoin="round"/></svg>';
        case 'ls': return 'L';
        case 'l3': return 'L3';
        case 'rs': return 'R';
        case 'r3': return 'R3';
        case 'back': return 'Share';
        case 'start': return 'Options';
      }
    } else {
      switch (key) {
        case 'lt': return 'LT';
        case 'rt': return 'RT';
        case 'lb': return 'LB';
        case 'rb': return 'RB';
        case 'a': return '<span class="gid-sym gid-sym-a">A</span>';
        case 'b': return '<span class="gid-sym gid-sym-b">B</span>';
        case 'x': return '<span class="gid-sym gid-sym-x" style="color: #00d2ff !important;">X</span>';
        case 'y': return '<span class="gid-sym gid-sym-y">Y</span>';
        case 'ls': return 'LS';
        case 'l3': return 'LS Click';
        case 'rs': return 'RS';
        case 'r3': return 'RS Click';
        case 'back': return 'View';
        case 'start': return 'Menu';
      }
    }
    return key.toUpperCase();
  }

  getBadgeClass(key) {
    if (key === 'a' || key === 'b' || key === 'x' || key === 'y') return 'badge-face';
    if (key === 'lt' || key === 'rt' || key === 'lb' || key === 'rb') return 'badge-trigger';
    if (key === 'ls' || key === 'rs' || key === 'l3' || key === 'r3') return 'badge-stick';
    if (key.startsWith('dpad')) return 'badge-dpad';
    return 'badge-system';
  }

  // Extracts only what the button does, stripping redundant button names
  cleanActionText(rawAction) {
    if (!rawAction) return '';
    let str = String(rawAction).trim();

    const buttonTerms = '(?:Left\\s+Trigger|Right\\s+Trigger|Left\\s+Bumper|Right\\s+Bumper|Left\\s+Stick|Right\\s+Stick|LT|RT|LB|RB|L1|L2|R1|R2|A|B|X|Y|Cross|Circle|Square|Triangle|LS|RS|L3|R3|D-?Pad(?:\\s+(?:Up|Down|Left|Right))?|DPad(?:\\s+(?:Up|Down|Left|Right))?|View|Share|Back|Select|Menu|Start|Options|Touchpad|Guide|Home)';
    const prefixRegex = new RegExp('^' + buttonTerms + '(?:\\s*[\\/\\-]\\s*' + buttonTerms + ')*\\s*[:\\-]?\\s*\\((.+)\\)$', 'i');
    const colonRegex = new RegExp('^' + buttonTerms + '(?:\\s*[\\/\\-]\\s*' + buttonTerms + ')*\\s*[:\\-]\\s*(.+)$', 'i');

    const m = str.match(prefixRegex);
    if (m && m[1]) {
      return m[1].trim();
    }
    const m2 = str.match(colonRegex);
    if (m2 && m2[1]) {
      return m2[1].trim();
    }
    return str;
  }

  // Determines whether a button has no in-game function or is unused
  isButtonUnused(rawAction) {
    if (!rawAction) return true;
    const str = String(rawAction).trim();
    const clean = this.cleanActionText(str).toLowerCase().trim();
    const rawLower = str.toLowerCase();

    const pureButtonNames = new Set([
      'dpad up', 'dpad down', 'dpad left', 'dpad right',
      'd-pad up', 'd-pad down', 'd-pad left', 'd-pad right',
      'left trigger', 'right trigger', 'left bumper', 'right bumper',
      'lt', 'rt', 'lb', 'rb', 'l1', 'l2', 'r1', 'r2',
      'a', 'b', 'x', 'y', 'cross', 'circle', 'square', 'triangle',
      'left stick', 'right stick', 'ls', 'rs', 'l3', 'r3',
      'view', 'share', 'back', 'select', 'menu', 'start', 'options',
      'unassigned', 'unused', 'not used', 'none', '-', 'n/a', 'null', 'undefined', 'no function', 'empty', 'not mapped', 'disabled'
    ]);

    return (
      clean === '' ||
      pureButtonNames.has(clean) ||
      pureButtonNames.has(rawLower)
    );
  }

  // Splits tap actions and hold actions into distinct rows
  parseActionItems(rawAction) {
    const cleaned = this.cleanActionText(rawAction);
    if (!cleaned) return [];
    const str = String(cleaned);
    if (/\(Hold\b/i.test(str)) {
      const parts = str.split('/').map(p => p.trim()).filter(Boolean);
      const tapParts = [];
      const holdParts = [];
      parts.forEach(p => {
        if (/\(Hold\b/i.test(p)) {
          const clean = p.replace(/\s*\(Hold.*?\)/gi, '').trim();
          holdParts.push(clean || p);
        } else {
          tapParts.push(p);
        }
      });
      const results = [];
      if (tapParts.length > 0) {
        results.push({ action: tapParts.join(' / '), isHold: false });
      }
      if (holdParts.length > 0) {
        results.push({ action: holdParts.join(' / '), isHold: true });
      }
      return results.length > 0 ? results : [{ action: str, isHold: false }];
    }
    return [{ action: str, isHold: false }];
  }

  formatComboKey(key) {
    const isPS = this.currentLayout === 'playstation';
    const k = String(key).trim();
    if (isPS) {
      switch (k.toUpperCase()) {
        case 'Y': return '△';
        case 'X': return '□';
        case 'B': return '○';
        case 'A': return '✕';
        case 'LB': return 'L1';
        case 'RB': return 'R1';
        case 'LT': return 'L2';
        case 'RT': return 'R2';
        case 'VIEW': return 'Touchpad';
        case 'MENU': return 'Options';
      }
    }
    return k;
  }

  renderControls(game) {
    if (!game || !this.leftCardsContainer || !this.rightCardsContainer) return;
    const c = game.controls || {};

    // 1. Render Left Cards (Action on Left, Badge on Right nearest to controller)
    let leftHtml = '';
    this.leftKeys.forEach(key => {
      const rawAction = c[key];
      if (this.isButtonUnused(rawAction)) return; // Exclude unused buttons from list

      const items = this.parseActionItems(rawAction);
      const badge = this.getBadgeMarkup(key);
      const badgeCls = this.getBadgeClass(key);

      items.forEach(item => {
        const holdTag = item.isHold ? '<span class="gid-card-hold-tag">HOLD</span>' : '';
        leftHtml += `
          <div class="gid-card gid-card-left${item.isHold ? ' gid-card-hold' : ''}" data-key="${key}" title="${item.action}">
            <span class="gid-card-action">${item.action}</span>
            <span class="gid-card-badge ${badgeCls}">${badge}${holdTag}</span>
          </div>
        `;
      });
    });
    this.leftCardsContainer.innerHTML = leftHtml;

    // 2. Render Right Cards (Badge on Left nearest to controller, Action on Right)
    let rightHtml = '';
    this.rightKeys.forEach(key => {
      const rawAction = c[key];
      if (this.isButtonUnused(rawAction)) return; // Exclude unused buttons from list

      const items = this.parseActionItems(rawAction);
      const badge = this.getBadgeMarkup(key);
      const badgeCls = this.getBadgeClass(key);

      items.forEach(item => {
        const holdTag = item.isHold ? '<span class="gid-card-hold-tag">HOLD</span>' : '';
        rightHtml += `
          <div class="gid-card gid-card-right${item.isHold ? ' gid-card-hold' : ''}" data-key="${key}" title="${item.action}">
            <span class="gid-card-badge ${badgeCls}">${badge}${holdTag}</span>
            <span class="gid-card-action">${item.action}</span>
          </div>
        `;
      });
    });
    this.rightCardsContainer.innerHTML = rightHtml;

    // 3. Attach hover events to cards
    this.bindHoverInteractions();

    
    // 4. Render Key Simultaneous Combos below controller (Only if multi-button combos exist)
    const combosSection = document.getElementById('gid-combos-section');
    const combosList = document.getElementById('gid-combos-list');
    if (combosSection && combosList) {
      if (game && game.combos && game.combos.length > 0) {
        let combosHtml = '';
        game.combos.forEach(c => {
          const badgesHtml = (c.keys || []).map(k => {
            const rawBadge = this.getBadgeMarkup(k.toLowerCase());
            return '<span class="combo-badge-key">' + rawBadge + '</span>';
          }).join('<span class="combo-plus">+</span>');

          combosHtml += `
            <div class="gid-card gid-combo-card" data-keys="${c.keys.join(',')}" title="${c.name}">
              <span class="gid-card-action">${c.name}</span>
              <span class="gid-card-badge badge-combo">${badgesHtml}</span>
            </div>
          `;
        });
        combosList.innerHTML = combosHtml;
        combosSection.style.display = 'flex';
      } else {
        combosSection.style.display = 'none';
        combosList.innerHTML = '';
      }
    }

    // 5. Lines removed per user request
    if (this.linesSvg) {
      this.linesSvg.style.display = 'none';
      this.linesSvg.innerHTML = '';
    }
  }

  bindHoverInteractions() {
    const cards = this.modal.querySelectorAll('.gid-card');
    cards.forEach(card => {
      if (card.dataset.keys) {
        const keys = card.dataset.keys.split(',').map(k => k.trim().toLowerCase());
        card.addEventListener('mouseenter', () => keys.forEach(k => this.highlightKey(k, true)));
        card.addEventListener('mouseleave', () => keys.forEach(k => this.highlightKey(k, false)));
      } else if (card.dataset.key) {
        const key = card.dataset.key;
        card.addEventListener('mouseenter', () => this.highlightKey(key, true));
        card.addEventListener('mouseleave', () => this.highlightKey(key, false));
      }
    });
  }

  // Get target SVG element corresponding to a key in the visualizer
  getTargetSvgElement(key) {
    const container = document.getElementById('guide-controller-view');
    if (!container) return null;

    const map = {
      lt: '#bg-lt',
      rt: '#bg-rt',
      lb: '#btn-lb',
      rb: '#btn-rb',
      back: '#btn-back',
      start: '#btn-start',
      dpad_up: '#btn-dpad-up',
      dpad_down: '#btn-dpad-down',
      dpad_left: '#btn-dpad-left',
      dpad_right: '#btn-dpad-right',
      ls: '#stick-left-circle',
      l3: '#stick-left-circle',
      'ls click': '#stick-left-circle',
      rs: '#stick-right-circle',
      r3: '#stick-right-circle',
      'rs click': '#stick-right-circle',
      a: '#btn-b0',
      b: '#btn-b1',
      x: '#btn-b2',
      y: '#btn-b3'
    };

    const sel = map[key];
    if (!sel) return null;
    return container.querySelector(sel);
  }

  // Draw smooth Bézier curve lines between each card badge and the controller button (disabled)
  drawConnectingLines() {
    if (this.linesSvg) {
      this.linesSvg.style.display = 'none';
      this.linesSvg.innerHTML = '';
    }
  }

  // Exact button lighting matching the controller visualizer
  highlightKey(key, active) {
    const cards = this.modal.querySelectorAll(`.gid-card[data-key="${key}"]`);
    cards.forEach(card => card.classList.toggle('active', active));

    const btnEl = this.getTargetSvgElement(key);
    if (btnEl && this.visualizer) {
      // Use the visualizer's authentic, crisp SVG button edge glow ONLY
      this.visualizer.setButtonActive(btnEl, active, '#38bdf8');
    }
  }

  // Live physical gamepad feedback when inside the guide
  handleLiveGamepadInput(gamepad) {
    if (!this.modal || this.modal.style.display === 'none' || !gamepad) return;

    // Update the visualizer
    if (this.visualizer) {
      const lx = gamepad.axes[0] || 0;
      const ly = gamepad.axes[1] || 0;
      const rx = gamepad.axes[2] || 0;
      const ry = gamepad.axes[3] || 0;
      this.visualizer.update(gamepad, { x: lx, y: ly }, { x: rx, y: ry });
    }

    // Highlight any pressed cards in the stage
    const btnMap = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'l3', 'r3', 'dpad_up', 'dpad_down', 'dpad_left', 'dpad_right'];
    gamepad.buttons.forEach((btn, idx) => {
      if (idx < btnMap.length) {
        const key = btnMap[idx];
        const isPressed = btn.pressed || btn.value > 0.15;
        this.highlightKey(key, isPressed);
      }
    });

    // Check stick movement for LS / RS
    const lsMoved = Math.hypot(gamepad.axes[0] || 0, gamepad.axes[1] || 0) > 0.25;
    const rsMoved = Math.hypot(gamepad.axes[2] || 0, gamepad.axes[3] || 0) > 0.25;
    this.highlightKey('ls', lsMoved);
    this.highlightKey('rs', rsMoved);
  }
}

// Global initialization
window.GameControlsGuide = GameControlsGuide;
window.addEventListener('DOMContentLoaded', () => {
  window.gameControlsGuide = new GameControlsGuide();
});
