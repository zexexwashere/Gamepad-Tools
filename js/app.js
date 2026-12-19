// Master Application Controller - Precision Engineering & Pro Motion Smoothing
document.addEventListener('DOMContentLoaded', () => {
  // Disable browser default right-click context menu for native app experience
  document.addEventListener('contextmenu', (e) => {
    if (e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
      e.preventDefault();
    }
  });

  // Allow F5 and Ctrl+R to reload the app interface
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F5' || (e.ctrlKey && (e.key === 'r' || e.key === 'R'))) {
      window.location.reload();
    }
  });

  // 1. Initialize Subsystems
  const core = new GamepadCore();
  const visualizer = new ControllerVisualizer('controller-view');
  const smoothingEngine = new ControllerSmoothingEngine();
  const leftStickBench = new StickBenchmark('left-stick-canvas', { name: 'Left Stick', deadzone: smoothingEngine.deadzone });
  const rightStickBench = new StickBenchmark('right-stick-canvas', { name: 'Right Stick', deadzone: smoothingEngine.deadzone });
  const pollingBench = new PollingBenchmark(null);

  // 2. DOM Elements
  const modeSelectionPanel = document.getElementById('mode-selection-panel');
  const btnSelectNormal = document.getElementById('btn-select-normal');
  const btnCreateVirtual = document.getElementById('btn-create-virtual');
  const createVirtualLabel = document.getElementById('create-virtual-label');
  const virtualStatusFeedback = document.getElementById('virtual-status-feedback');
  const btnOpenFixCockpit = document.getElementById('btn-open-fix-cockpit');
  const btnSwitchMode = document.getElementById('btn-switch-mode');
  const emptyStateFixTip = document.getElementById('empty-state-fix-tip');

  const noControllerBanner = document.getElementById('no-controller-banner');
  const dashboardContent = document.getElementById('dashboard-content');
  const controllerSelect = document.getElementById('controller-select');

  let currentAppMode = 'selection'; // 'selection', 'normal', 'fix'

  // Left Stick Elements
  const lsCoords = document.getElementById('ls-coords');
  const lsAvgError = document.getElementById('ls-avg-error');
  const lsMaxError = document.getElementById('ls-max-error');
  const lsCoverage = document.getElementById('ls-coverage');
  const lsDrift = document.getElementById('ls-drift');
  const lsRawDrift = document.getElementById('ls-raw-drift');
  const btnResetLs = document.getElementById('btn-reset-ls');

  // Right Stick Elements
  const rsCoords = document.getElementById('rs-coords');
  const rsAvgError = document.getElementById('rs-avg-error');
  const rsMaxError = document.getElementById('rs-max-error');
  const rsCoverage = document.getElementById('rs-coverage');
  const rsDrift = document.getElementById('rs-drift');
  const rsRawDrift = document.getElementById('rs-raw-drift');
  const btnResetRs = document.getElementById('btn-reset-rs');

  // Polling Elements
  const currentHzEl = document.getElementById('current-hz');
  const avgHzEl = document.getElementById('avg-hz');
  const latencyEl = document.getElementById('latency-ms');
  const btnResetPolling = document.getElementById('btn-reset-polling');

  // Rumble Elements
  const btnQuickRumble = document.getElementById('btn-quick-rumble');
  const btnToggleRumbleSettings = document.getElementById('btn-toggle-rumble-settings');
  const rumbleDrawer = document.getElementById('rumble-drawer');
  const weakSlider = document.getElementById('rumble-weak');
  const strongSlider = document.getElementById('rumble-strong');
  const durationSlider = document.getElementById('rumble-duration');
  const weakVal = document.getElementById('rumble-weak-val');
  const strongVal = document.getElementById('rumble-strong-val');
  const durationVal = document.getElementById('rumble-duration-val');

  // Raw Inspector Toggle
  const btnToggleInspector = document.getElementById('btn-toggle-inspector');
  const inspectorSection = document.getElementById('inspector-section');
  const inspectorChevron = document.getElementById('inspector-chevron');

  // Layout switcher buttons
  const segmentedControl = document.querySelector('.top-bar-center .segmented-control');
  const segBtns = document.querySelectorAll('.seg-btn');

  // Audio Toggle
  const btnToggleAudio = document.getElementById('btn-toggle-audio');
  const audioIcon = document.getElementById('audio-icon');
  const audioLabel = document.getElementById('audio-label');

  // Raw Tables
  const buttonsTableBody = document.getElementById('raw-buttons-tbody');
  const axesTableBody = document.getElementById('raw-axes-tbody');

  // Report Modal
  const btnExportReport = document.getElementById('btn-export-report');
  const reportModal = document.getElementById('report-modal');
  const reportTextarea = document.getElementById('report-content');
  const btnCopyReport = document.getElementById('btn-copy-report');
  const copyBtnText = document.getElementById('copy-btn-text');
  const btnCloseModal = document.getElementById('btn-close-modal');

  // Standard Button Names
  const buttonNames = [
    'A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle',
    'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2',
    'Back / View', 'Start / Menu', 'L3 (Stick)', 'R3 (Stick)',
    'D-Pad Up', 'D-Pad Down', 'D-Pad Left', 'D-Pad Right',
    'Guide / Home', 'Touchpad'
  ];

  // Multi-Color Theme Manager
  const themeSwitcherWrapper = document.querySelector('.theme-switcher-wrapper');
  const themeBtn = document.getElementById('btn-theme-switcher');
  const themeMenu = document.getElementById('theme-dropdown-menu');
  const themeItems = document.querySelectorAll('.theme-item');
  const themeDotA = document.getElementById('theme-dot-a');
  const themeDotB = document.getElementById('theme-dot-b');
  const themeBtnLabel = document.getElementById('theme-btn-label');

  const themeConfig = {
    'cyber-plum': {
      name: 'Velvet Plum',
      dots: ['#381460', '#F6C3E5']
    },
    'sage-rose': {
      name: 'Sage & Rose',
      dots: ['#86A788', '#FFCFCF']
    },
    'crimson-blossom': {
      name: 'Crimson & Blossom',
      dots: ['#850E35', '#EE6983']
    },
    'imperial-rose': {
      name: 'Imperial Violet',
      dots: ['#540863', '#E49BA6']
    },
    'classic-slate': {
      name: 'Classic Slate',
      dots: ['#090c13', '#38bdf8']
    }
  };

  function applyTheme(themeKey) {
    if (!themeConfig[themeKey]) themeKey = 'cyber-plum';
    document.body.dataset.theme = themeKey;
    localStorage.setItem('gamepad_tools_theme', themeKey);

    const cfg = themeConfig[themeKey];
    if (themeDotA && themeDotB && cfg) {
      themeDotA.style.background = cfg.dots[0];
      themeDotB.style.background = cfg.dots[1];
    }
    if (themeBtnLabel) {
      themeBtnLabel.textContent = 'Theme';
    }

    themeItems.forEach(item => {
      item.classList.toggle('active', item.dataset.theme === themeKey);
    });
  }

  // Persisted theme or default to Velvet Plum (Palette 1)
  const savedTheme = localStorage.getItem('gamepad_tools_theme') || 'cyber-plum';
  applyTheme(savedTheme);

  if (themeBtn && themeMenu) {
    themeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = themeMenu.style.display === 'block';
      themeMenu.style.display = isVisible ? 'none' : 'block';
    });

    themeItems.forEach(item => {
      item.addEventListener('click', () => {
        applyTheme(item.dataset.theme);
        themeMenu.style.display = 'none';
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.theme-switcher-wrapper')) {
        themeMenu.style.display = 'none';
      }
    });
  }

  // 3. UI Event Listeners
  btnResetLs.addEventListener('click', () => leftStickBench.reset());
  btnResetRs.addEventListener('click', () => rightStickBench.reset());
  btnResetPolling.addEventListener('click', () => pollingBench.reset());

  const p1StatusPill = document.getElementById('p1-status-pill');
  const p1StatusText = document.getElementById('p1-status-text');
  const liveSlotBanner = document.getElementById('live-slot-banner');
  const bannerIcon = document.getElementById('banner-icon');
  const bannerText = document.getElementById('banner-text');

  let virtualActive = false;
  let slotMap = { virtual: null, physical: null, virtual_is_p1: false };

  function updateP1StatusUI() {
    if (!p1StatusPill || !p1StatusText) return;

    if (currentAppMode !== 'fix' || !virtualActive) {
      p1StatusPill.style.display = 'none';
      if (liveSlotBanner) liveSlotBanner.style.display = 'none';
      return;
    }

    p1StatusPill.style.display = 'inline-flex';
    const hasControllers = Object.keys(core.controllers).length > 0;
    if (liveSlotBanner) {
      liveSlotBanner.style.display = hasControllers ? 'flex' : 'none';
    }

    if (slotMap.virtual_is_p1) {
      p1StatusPill.className = 'status-pill status-pill-p1';
      p1StatusPill.title = 'Virtual controller is active and ready for games.';
      p1StatusText.textContent = '🟢 Fix Active';

      if (liveSlotBanner) {
        liveSlotBanner.className = 'live-status-banner banner-p1-good';
        if (bannerIcon) bannerIcon.textContent = '🟢';
        if (bannerText) bannerText.innerHTML = '<strong>Fix Active:</strong> Virtual controller is connected and ready for games.';
      }
    } else {
      p1StatusPill.className = 'status-pill status-pill-p2';
      p1StatusPill.title = 'Create Virtual Controller before connecting your controller';
      p1StatusText.textContent = '⚠️ Reconnect Needed';

      if (liveSlotBanner) {
        liveSlotBanner.className = 'live-status-banner banner-p1-warn';
        if (bannerIcon) bannerIcon.textContent = '⚠️';
        if (bannerText) bannerText.innerHTML = '<strong>Action needed:</strong> Create Virtual Controller before connecting your controller';
      }
    }
  }

  function showSetupInstructions() {
    alert("To use the Joystick Fix:\n\nCreate Virtual Controller before connecting your controller");
  }

  if (p1StatusPill) {
    p1StatusPill.addEventListener('click', showSetupInstructions);
  }
  if (liveSlotBanner) {
    liveSlotBanner.addEventListener('click', () => {
      if (!slotMap.virtual_is_p1) {
        showSetupInstructions();
      }
    });
  }

  function updateVirtualBtnUI() {
    if (!btnCreateVirtual || !createVirtualLabel) return;
    btnCreateVirtual.classList.remove('is-loading');
    const svg = btnCreateVirtual.querySelector('svg');
    if (virtualActive) {
      createVirtualLabel.textContent = 'Remove Virtual Controller';
      btnCreateVirtual.className = 'mode-action-btn btn-danger';
      if (svg) {
        svg.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
      }
      if (virtualStatusFeedback) {
        virtualStatusFeedback.style.display = 'none';
        virtualStatusFeedback.innerHTML = '';
      }
      if (btnOpenFixCockpit) {
        btnOpenFixCockpit.style.display = 'inline-flex';
      }
    } else {
      createVirtualLabel.textContent = 'Create Virtual Controller';
      btnCreateVirtual.className = 'mode-action-btn btn-primary';
      if (svg) {
        svg.innerHTML = '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>';
      }
      if (virtualStatusFeedback) {
        virtualStatusFeedback.style.display = 'none';
      }
      if (btnOpenFixCockpit) {
        btnOpenFixCockpit.style.display = 'none';
      }
    }
  }

  async function checkSlotMap() {
    try {
      const res = await fetch('slot_info.json?t=' + Date.now());
      if (res.ok) {
        const data = await res.json();
        if (data && data.virtual !== undefined && data.virtual !== null) {
          slotMap = data;
          virtualActive = true;
        } else {
          slotMap = { virtual: null, physical: null, virtual_is_p1: false };
          virtualActive = false;
        }
      } else {
        slotMap = { virtual: null, physical: null, virtual_is_p1: false };
        virtualActive = false;
      }
    } catch (e) {
      slotMap = { virtual: null, physical: null, virtual_is_p1: false };
      virtualActive = false;
    }
    updateVirtualBtnUI();
    updateP1StatusUI();
    const allGps = Object.values(core.controllers);
    if (allGps.length > 0) {
      updateControllerDropdown(allGps, core.selectedIndex);
    }
  }

  setInterval(checkSlotMap, 1000);
  checkSlotMap();

  // Mode Selection State & Flow
  function enterMode(mode) {
    currentAppMode = mode;
    if (mode === 'selection') {
      if (modeSelectionPanel) modeSelectionPanel.style.display = 'flex';
      if (dashboardContent) dashboardContent.style.display = 'none';
      if (noControllerBanner) noControllerBanner.style.display = 'none';
      if (btnSwitchMode) btnSwitchMode.style.display = 'none';
      if (segmentedControl) {
        segmentedControl.style.setProperty('display', 'none', 'important');
        segmentedControl.classList.add('hidden');
      }
      if (p1StatusPill) p1StatusPill.style.display = 'none';
      if (liveSlotBanner) liveSlotBanner.style.display = 'none';
      if (themeSwitcherWrapper) themeSwitcherWrapper.style.display = 'inline-block';
      updateVirtualBtnUI();
      return;
    }

    if (modeSelectionPanel) modeSelectionPanel.style.display = 'none';
    if (btnSwitchMode) btnSwitchMode.style.display = 'inline-flex';
    if (segmentedControl) {
      segmentedControl.style.setProperty('display', 'flex', 'important');
      segmentedControl.classList.remove('hidden');
    }
    if (themeSwitcherWrapper) themeSwitcherWrapper.style.display = 'none';
    if (themeMenu) themeMenu.style.display = 'none';

    if (mode === 'normal') {
      // Normal Testing: Raw real controller, NO fix applied
      smoothingEngine.setPreset('off');
      if (emptyStateFixTip) emptyStateFixTip.style.display = 'none';
      if (p1StatusPill) p1StatusPill.style.display = 'none';
      if (liveSlotBanner) liveSlotBanner.style.display = 'none';
      const cockpitFilterBtn = document.getElementById('btn-open-fix-filters-cockpit');
      if (cockpitFilterBtn) cockpitFilterBtn.style.display = 'none';
      const cockpitSlotBtn = document.getElementById('btn-open-slot-blocker-cockpit');
      if (cockpitSlotBtn) cockpitSlotBtn.style.display = 'none';
    } else if (mode === 'fix') {
      // Joystick Fix: Virtual controller ALWAYS uses the fix
      smoothingEngine.setPreset('on');
      if (emptyStateFixTip) emptyStateFixTip.style.display = 'block';
      const cockpitFilterBtn = document.getElementById('btn-open-fix-filters-cockpit');
      if (cockpitFilterBtn) cockpitFilterBtn.style.display = 'inline-flex';
      const cockpitSlotBtn = document.getElementById('btn-open-slot-blocker-cockpit');
      if (cockpitSlotBtn) cockpitSlotBtn.style.display = 'inline-flex';
      updateP1StatusUI();
    }

    leftStickBench.setDeadzone(smoothingEngine.deadzone);
    rightStickBench.setDeadzone(smoothingEngine.deadzone);
    leftStickBench.reset();
    rightStickBench.reset();
    pollingBench.reset();

    const hasControllers = Object.keys(core.controllers).length > 0;
    autoSelectController();
    showDashboard(hasControllers);
  }

  if (btnSelectNormal) {
    btnSelectNormal.addEventListener('click', () => enterMode('normal'));
  }

  if (btnOpenFixCockpit) {
    btnOpenFixCockpit.addEventListener('click', () => enterMode('fix'));
  }

  if (btnSwitchMode) {
    btnSwitchMode.addEventListener('click', () => enterMode('selection'));
  }

  // Toggle virtual controller creation / removal with smooth shape morphing
  if (btnCreateVirtual) {
    btnCreateVirtual.addEventListener('click', async () => {
      btnCreateVirtual.disabled = true;
      btnCreateVirtual.classList.add('is-loading');

      const minDelay = new Promise(resolve => setTimeout(resolve, 550));

      if (virtualActive) {
        // User clicks to REMOVE existing virtual controller
        createVirtualLabel.textContent = 'Removing Virtual Controller...';
        try {
          const fetchPromise = fetch('/api/stop-virtual').then(r => r.json());
          const [data] = await Promise.all([fetchPromise, minDelay]);
          if (data && data.status === 'ok') {
            virtualActive = false;
            slotMap = { virtual: null, physical: null, virtual_is_p1: false };
            updateVirtualBtnUI();
            updateP1StatusUI();
            autoSelectController();
            if (virtualStatusFeedback) {
              virtualStatusFeedback.style.display = 'none';
              virtualStatusFeedback.textContent = '';
            }
          } else {
            updateVirtualBtnUI();
          }
        } catch (err) {
          await minDelay;
          updateVirtualBtnUI();
        } finally {
          btnCreateVirtual.disabled = false;
        }
      } else {
        // User clicks to CREATE virtual controller
        createVirtualLabel.textContent = 'Creating Virtual Controller...';
        try {
          const fetchPromise = fetch('/api/create-virtual').then(r => r.json());
          const [data] = await Promise.all([fetchPromise, minDelay]);
          if (data && data.status === 'ok') {
            virtualActive = true;
            updateVirtualBtnUI();
            await checkSlotMap();
            enterMode('fix');
          } else {
            updateVirtualBtnUI();
          }
        } catch (err) {
          await minDelay;
          updateVirtualBtnUI();
          if (virtualStatusFeedback) {
            virtualStatusFeedback.style.display = 'block';
            virtualStatusFeedback.style.color = '#ef4444';
            virtualStatusFeedback.textContent = 'Please launch GamepadFixer.exe to create virtual controllers.';
          }
        } finally {
          btnCreateVirtual.disabled = false;
        }
      }
    });
  }

  function autoSelectController() {
    const allGps = Object.values(core.controllers);
    if (allGps.length === 0) return;

    if (currentAppMode === 'normal' || !virtualActive) {
      // Normal Testing: Raw real controller, NO fix applied
      smoothingEngine.setPreset('off');
      let target = (slotMap.physical !== undefined && slotMap.physical !== null) ? slotMap.physical : null;
      if (target === null || !core.controllers[target]) {
        const keys = Object.keys(core.controllers).map(k => parseInt(k));
        const realCandidate = keys.find(k => k !== slotMap.virtual);
        target = (realCandidate !== undefined) ? realCandidate : keys[0];
      }
      if (core.controllers[target]) {
        core.selectController(target);
      }
    } else {
      // Joystick Fix: Virtual controller ALWAYS uses the fix
      smoothingEngine.setPreset('on');
      const target = (slotMap.virtual !== undefined && slotMap.virtual !== null) ? slotMap.virtual : 0;
      if (core.controllers[target]) {
        core.selectController(target);
      } else {
        const first = Object.keys(core.controllers)[0];
        if (first !== undefined) core.selectController(parseInt(first));
      }
    }
    leftStickBench.setDeadzone(smoothingEngine.deadzone);
    rightStickBench.setDeadzone(smoothingEngine.deadzone);
    controllerSelect.value = core.selectedIndex;
    updateControllerDropdown(allGps, core.selectedIndex);
  }

  segBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      segBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      visualizer.setLayout(btn.dataset.layout);
    });
  });

  // Tracking / Deadframe Clutter Toggle
  const btnToggleTracking = document.getElementById('btn-toggle-tracking');
  const trackingLabel = document.getElementById('tracking-label');
  if (btnToggleTracking) {
    btnToggleTracking.addEventListener('click', () => {
      const newState = !leftStickBench.showTracking;
      leftStickBench.toggleTracking(newState);
      rightStickBench.toggleTracking(newState);
      btnToggleTracking.classList.toggle('active', newState);
      trackingLabel.textContent = newState ? 'Tracking: Trails' : 'Tracking: Clean';
    });
  }

  // Audio Toggle
  if (btnToggleAudio) {
    btnToggleAudio.addEventListener('click', () => {
    const isEnabled = !window.audioManager.enabled;
    window.audioManager.toggle(isEnabled);
    btnToggleAudio.classList.toggle('active', isEnabled);
    if (isEnabled) {
      audioLabel.textContent = 'Sound ON';
      audioIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`;
    } else {
      audioLabel.textContent = 'Sound';
      audioIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`;
    }
  });
  }

  // Rumble Drawer Toggle & Controls
  btnToggleRumbleSettings.addEventListener('click', () => {
    const isHidden = rumbleDrawer.style.display === 'none';
    rumbleDrawer.style.display = isHidden ? 'flex' : 'none';
  });

  weakSlider.addEventListener('input', () => weakVal.textContent = `${Math.round(weakSlider.value * 100)}%`);
  strongSlider.addEventListener('input', () => strongVal.textContent = `${Math.round(strongSlider.value * 100)}%`);
  durationSlider.addEventListener('input', () => durationVal.textContent = `${durationSlider.value} ms`);

  btnQuickRumble.addEventListener('click', async () => {
    const activeGp = core.getActiveGamepad();
    if (!activeGp) return;

    visualizer.triggerVibrationVisual(true);
    await window.vibrationTester.testRumble(activeGp, {
      weak: parseFloat(weakSlider.value),
      strong: parseFloat(strongSlider.value),
      duration: parseInt(durationSlider.value)
    });
    visualizer.triggerVibrationVisual(false);
  });

  document.querySelectorAll('.btn-preset').forEach(preset => {
    preset.addEventListener('click', async () => {
      const activeGp = core.getActiveGamepad();
      if (!activeGp) return;
      const type = preset.dataset.preset;
      visualizer.triggerVibrationVisual(true);

      if (type === 'pulse') {
        await window.vibrationTester.pulsePattern(activeGp, 3, 0.7, 0.7);
      } else if (type === 'heavy') {
        await window.vibrationTester.testRumble(activeGp, { weak: 1.0, strong: 1.0, duration: 500 });
      } else if (type === 'weak-only') {
        await window.vibrationTester.testRumble(activeGp, { weak: 0.9, strong: 0, duration: 300 });
      } else if (type === 'strong-only') {
        await window.vibrationTester.testRumble(activeGp, { weak: 0, strong: 0.9, duration: 300 });
      }
      visualizer.triggerVibrationVisual(false);
    });
  });

  // Fix Filters Modal & Live Config Sync
  const fixFiltersModal = document.getElementById('fix-filters-modal');
  const btnOpenFixFiltersHome = document.getElementById('btn-open-fix-filters-home');
  const btnOpenFixFiltersCockpit = document.getElementById('btn-open-fix-filters-cockpit');
  const btnCloseFixFilters = document.getElementById('btn-close-fix-filters');
  const toggleAllFilters = document.getElementById('toggle-all-filters');
  const toggleSwapXy = document.getElementById('toggle-swap-xy');
  const fixFilterCheckboxes = document.querySelectorAll('.fix-filter-item');

  const defaultFixConfig = {
    anti_drift: true,
    anti_stutter: true,
    anti_crosstalk: true,
    strict_crosstalk_lock: false,
    jitter_filter: true,
    anti_snapback: true,
    response_curve: true,
    swap_xy: false
  };

  let currentFixConfig = { ...defaultFixConfig };

  function syncFixFilterUI() {
    let allOn = true;
    let anyOn = false;
    fixFilterCheckboxes.forEach(cb => {
      const key = cb.dataset.key;
      const val = !!currentFixConfig[key];
      cb.checked = val;
      if (val) anyOn = true;
      else allOn = false;
    });
    if (toggleSwapXy) {
      toggleSwapXy.checked = !!currentFixConfig.swap_xy;
    }
    if (toggleAllFilters) {
      toggleAllFilters.checked = allOn;
      toggleAllFilters.indeterminate = anyOn && !allOn;
    }
  }

  async function saveFixConfig(cfg) {
    currentFixConfig = { ...cfg };
    smoothingEngine.setConfig(currentFixConfig);
    if (currentAppMode === 'fix') {
      leftStickBench.setDeadzone(smoothingEngine.deadzone);
      rightStickBench.setDeadzone(smoothingEngine.deadzone);
    }
    try {
      localStorage.setItem('gamepad_fix_config', JSON.stringify(currentFixConfig));
    } catch (e) {}
    try {
      await fetch('/api/fix-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentFixConfig)
      });
    } catch (e) {}
  }

  async function loadFixConfig() {
    try {
      const saved = localStorage.getItem('gamepad_fix_config');
      if (saved) currentFixConfig = { ...defaultFixConfig, ...JSON.parse(saved) };
    } catch (e) {}
    try {
      const res = await fetch('/api/fix-config');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object' && 'anti_drift' in data) {
          currentFixConfig = { ...defaultFixConfig, ...data };
        }
      }
    } catch (e) {}
    syncFixFilterUI();
    smoothingEngine.setConfig(currentFixConfig);
  }

  loadFixConfig();

  function openFixFiltersModal() {
    if (fixFiltersModal) {
      syncFixFilterUI();
      fixFiltersModal.style.display = 'flex';
      fixFiltersModal.classList.add('open');
    }
  }

  function closeFixFiltersModal() {
    if (fixFiltersModal) {
      fixFiltersModal.style.display = 'none';
      fixFiltersModal.classList.remove('open');
    }
  }

  if (btnOpenFixFiltersHome) btnOpenFixFiltersHome.addEventListener('click', openFixFiltersModal);
  if (btnOpenFixFiltersCockpit) btnOpenFixFiltersCockpit.addEventListener('click', openFixFiltersModal);
  if (btnCloseFixFilters && fixFiltersModal) {
    btnCloseFixFilters.addEventListener('click', closeFixFiltersModal);
    fixFiltersModal.addEventListener('click', (e) => {
      if (e.target === fixFiltersModal) closeFixFiltersModal();
    });
  }

  if (toggleAllFilters) {
    toggleAllFilters.addEventListener('change', () => {
      const val = toggleAllFilters.checked;
      const nextCfg = { ...currentFixConfig };
      fixFilterCheckboxes.forEach(cb => { nextCfg[cb.dataset.key] = val; });
      currentFixConfig = nextCfg;
      syncFixFilterUI();
      saveFixConfig(currentFixConfig);
    });
  }

  if (toggleSwapXy) {
    toggleSwapXy.addEventListener('change', () => {
      currentFixConfig.swap_xy = toggleSwapXy.checked;
      syncFixFilterUI();
      saveFixConfig(currentFixConfig);
    });
  }

  fixFilterCheckboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      currentFixConfig[cb.dataset.key] = cb.checked;
      syncFixFilterUI();
      saveFixConfig(currentFixConfig);
    });
  });

  // Game Slot Blocker Modal
  const slotBlockerModal = document.getElementById('slot-blocker-modal');
  const btnOpenSlotBlocker = document.getElementById('btn-open-slot-blocker');
  const btnOpenSlotBlockerCockpit = document.getElementById('btn-open-slot-blocker-cockpit');
  const btnCloseSlotBlocker = document.getElementById('btn-close-slot-blocker');
  const btnAddBlockedGame = document.getElementById('btn-add-blocked-game');
  const blockedGamesList = document.getElementById('blocked-games-list');

  const dinputHelperNote = document.getElementById('dinput-helper-note');

  function renderBlockedGames(games, dinputAvailable) {
    if (!blockedGamesList) return;
    const diAvail = dinputAvailable || { x64: false, x86: false };
    if (dinputHelperNote) {
      dinputHelperNote.style.display = (!diAvail.x64 && !diAvail.x86) ? 'block' : 'none';
    }
    if (!games || games.length === 0) {
      blockedGamesList.innerHTML = '<div class="blocked-games-empty">No games added yet. Click "+ Add Game (.exe)" to select a game.</div>';
      return;
    }
    blockedGamesList.innerHTML = '';
    games.forEach(g => {
      const row = document.createElement('div');
      row.className = 'blocked-game-row';

      const info = document.createElement('div');
      info.className = 'blocked-game-info';

      const titleRow = document.createElement('div');
      titleRow.className = 'blocked-game-title-row';
      const title = document.createElement('span');
      title.className = 'blocked-game-name';
      title.textContent = g.name || 'Game';
      const badge = document.createElement('span');
      badge.className = 'arch-badge';
      badge.textContent = g.arch || 'x64';
      titleRow.appendChild(title);
      titleRow.appendChild(badge);

      const pathEl = document.createElement('span');
      pathEl.className = 'blocked-game-path';
      pathEl.textContent = g.dirPath || g.exePath || '';
      pathEl.title = g.exePath || '';

      info.appendChild(titleRow);
      info.appendChild(pathEl);

      const controls = document.createElement('div');
      controls.className = 'blocked-game-controls';

      const diBtn = document.createElement('button');
      const archKey = g.arch === 'x86' ? 'x86' : 'x64';
      const hasDi = !!diAvail[archKey];
      diBtn.className = 'btn-di-toggle' + (g.blockDirectInput ? ' active' : '');
      diBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 12l2 2 4-4"></path></svg>';
      diBtn.disabled = !hasDi;
      diBtn.title = hasDi
        ? (g.blockDirectInput ? 'DirectInput blocked (click to allow)' : 'Click to also block DirectInput (Devreorder)')
        : `Place Devreorder dinput8.dll in slot_blocker\\${archKey} to enable`;
      diBtn.addEventListener('click', async () => {
        try {
          const res = await fetch('/api/slot-blocker/toggle-dinput', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: g.id, blockDirectInput: !g.blockDirectInput })
          });
          const data = await res.json();
          if (data && data.games) renderBlockedGames(data.games, data.dinputAvailable);
        } catch (e) {}
      });

      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.className = 'apple-switch';
      toggle.checked = !!g.enabled;
      toggle.title = g.enabled ? 'Slot 1 blocked (click to disable)' : 'Disabled (click to enable)';
      toggle.addEventListener('change', async () => {
        try {
          const res = await fetch('/api/slot-blocker/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: g.id, enabled: toggle.checked })
          });
          const data = await res.json();
          if (data && data.games) renderBlockedGames(data.games, data.dinputAvailable);
        } catch (e) {}
      });

      const removeBtn = document.createElement('button');
      removeBtn.className = 'btn-remove-game';
      removeBtn.title = 'Remove DLLs and delete from list';
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', async () => {
        try {
          const res = await fetch('/api/slot-blocker/remove', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: g.id })
          });
          const data = await res.json();
          if (data && data.games) renderBlockedGames(data.games, data.dinputAvailable);
        } catch (e) {}
      });

      controls.appendChild(diBtn);
      controls.appendChild(toggle);
      controls.appendChild(removeBtn);

      row.appendChild(info);
      row.appendChild(controls);
      blockedGamesList.appendChild(row);
    });
  }

  async function refreshBlockedGames() {
    try {
      const res = await fetch('/api/slot-blocker/list');
      if (res.ok) {
        const data = await res.json();
        renderBlockedGames(data.games || [], data.dinputAvailable);
      }
    } catch (e) {}
  }

  function openSlotBlockerModal() {
    if (slotBlockerModal) {
      slotBlockerModal.style.display = 'flex';
      slotBlockerModal.classList.add('open');
      refreshBlockedGames();
    }
  }

  if (btnOpenSlotBlocker && slotBlockerModal) {
    btnOpenSlotBlocker.addEventListener('click', openSlotBlockerModal);
  }
  if (btnOpenSlotBlockerCockpit && slotBlockerModal) {
    btnOpenSlotBlockerCockpit.addEventListener('click', openSlotBlockerModal);
  }

  function closeSlotBlockerModal() {
    if (slotBlockerModal) {
      slotBlockerModal.style.display = 'none';
      slotBlockerModal.classList.remove('open');
    }
  }

  if (btnCloseSlotBlocker && slotBlockerModal) {
    btnCloseSlotBlocker.addEventListener('click', closeSlotBlockerModal);
    slotBlockerModal.addEventListener('click', (e) => {
      if (e.target === slotBlockerModal) closeSlotBlockerModal();
    });
  }

  if (btnAddBlockedGame) {
    btnAddBlockedGame.addEventListener('click', async () => {
      btnAddBlockedGame.disabled = true;
      const origText = btnAddBlockedGame.textContent;
      btnAddBlockedGame.textContent = 'Select Game .exe...';
      try {
        const res = await fetch('/api/slot-blocker/add', { method: 'POST' });
        const data = await res.json();
        if (data && data.games) renderBlockedGames(data.games, data.dinputAvailable);
      } catch (e) {}
      btnAddBlockedGame.disabled = false;
      btnAddBlockedGame.textContent = origText;
    });
  }

  // Raw Inspector Toggle
  if (btnToggleInspector) {
    btnToggleInspector.addEventListener('click', () => {
      const isHidden = inspectorSection.style.display === 'none';
      inspectorSection.style.display = isHidden ? 'block' : 'none';
      if (inspectorChevron) inspectorChevron.classList.toggle('rotated', isHidden);
      if (isHidden) {
        inspectorSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // Controller Selector Dropdown
  controllerSelect.addEventListener('change', (e) => {
    const idx = parseInt(e.target.value);
    core.selectController(idx);
    leftStickBench.reset();
    rightStickBench.reset();
    pollingBench.reset();

    // Virtual controller always uses the fix; physical controller does not
    if (virtualActive && idx === slotMap.virtual) {
      smoothingEngine.setPreset('on');
    } else {
      smoothingEngine.setPreset('off');
    }
    leftStickBench.setDeadzone(smoothingEngine.deadzone);
    rightStickBench.setDeadzone(smoothingEngine.deadzone);
  });

  // Export Test Report (if button exists)
  if (btnExportReport) {
    btnExportReport.addEventListener('click', () => {
      const gp = core.getActiveGamepad();
      if (!gp) return;

      const report = `======================================================
CONTROLLER HARDWARE BENCHMARK & DRIFT REPORT
Generated on: ${new Date().toLocaleString()}
======================================================

DEVICE:
- Model: ${gp.id}
- Index: P${gp.index + 1}
- Mapping: ${gp.mapping || 'standard'}
- Active Profile: ${smoothingProfileSelect.options[smoothingProfileSelect.selectedIndex].text}

STICK PERFORMANCE & DRIFT ELIMINATION:
------------------------------------------------------
[Left Stick]
- Circularity Error (Avg): ${leftStickBench.avgError.toFixed(2)}%
- Circularity Error (Max): ${leftStickBench.maxError.toFixed(2)}%
- Physical Raw Drift: ${(leftStickBench.rawDriftDist * 100).toFixed(2)}%
- Output Drift (Corrected): ${(leftStickBench.correctedDriftDist * 100).toFixed(2)}%
- Perimeter Coverage: ${leftStickBench.coveragePercentage}%
- Assessment: ${leftStickBench.qualityRating.text}

[Right Stick]
- Circularity Error (Avg): ${rightStickBench.avgError.toFixed(2)}%
- Circularity Error (Max): ${rightStickBench.maxError.toFixed(2)}%
- Physical Raw Drift: ${(rightStickBench.rawDriftDist * 100).toFixed(2)}%
- Output Drift (Corrected): ${(rightStickBench.correctedDriftDist * 100).toFixed(2)}%
- Perimeter Coverage: ${rightStickBench.coveragePercentage}%
- Assessment: ${rightStickBench.qualityRating.text}

POLLING RATE & LATENCY:
------------------------------------------------------
- Current Polling Rate: ${pollingBench.currentHz} Hz
- Average Polling Rate: ${pollingBench.avgHz} Hz
- Estimated Latency: ${pollingBench.latencyMs} ms
- Jitter: ±${pollingBench.jitterMs} ms

ANALOG TRIGGERS:
------------------------------------------------------
- LT / L2: ${(gp.buttons[6]?.value * 100).toFixed(1)}%
- RT / R2: ${(gp.buttons[7]?.value * 100).toFixed(1)}%
======================================================`;

      reportTextarea.value = report;
      reportModal.style.display = 'flex';
    });
  }

  btnCopyReport.addEventListener('click', () => {
    reportTextarea.select();
    navigator.clipboard.writeText(reportTextarea.value).then(() => {
      copyBtnText.textContent = 'Copied!';
      setTimeout(() => copyBtnText.textContent = 'Copy to Clipboard', 2000);
    });
  });

  btnCloseModal.addEventListener('click', () => {
    reportModal.style.display = 'none';
  });

  // 4. Gamepad Callbacks
  core.on('onConnect', (gamepad, allGamepads) => {
    autoSelectController();
    showDashboard(true);
    updateP1StatusUI();
  });

  core.on('onDisconnect', (gamepad, allGamepads) => {
    updateControllerDropdown(allGamepads, core.selectedIndex);
    if (allGamepads.length === 0) {
      showDashboard(false);
    }
    updateP1StatusUI();
  });

  core.on('onUpdate', (gamepad) => {
    pollingBench.sample(gamepad.timestamp);

    // Live controller feedback for Game Controls Guide
    if (window.gameControlsGuide) {
      window.gameControlsGuide.handleLiveGamepadInput(gamepad);
    }

    // Extract raw stick inputs
    const rawLx = gamepad.axes[0] || 0;
    const rawLy = gamepad.axes[1] || 0;
    const rawRx = gamepad.axes[2] || 0;
    const rawRy = gamepad.axes[3] || 0;

    // Process through Pro Smoothing & Drift Elimination Engine
    const leftProcessed = smoothingEngine.processLeft(rawLx, rawLy);
    const rightProcessed = smoothingEngine.processRight(rawRx, rawRy);

    // Update Visualizer with smoothed stick displacement
    visualizer.update(gamepad, leftProcessed, rightProcessed);

    // Update Stick Benchmarks with both processed and raw coordinates
    leftStickBench.update(leftProcessed, { x: rawLx, y: rawLy });
    rightStickBench.update(rightProcessed, { x: rawRx, y: rawRy });

    // Left Stick UI
    lsAvgError.textContent = `${leftStickBench.avgError.toFixed(2)}%`;
    lsMaxError.textContent = `${leftStickBench.maxError.toFixed(2)}%`;
    lsCoverage.textContent = `Cov: ${leftStickBench.coveragePercentage}%`;
    lsCoords.textContent = `X: ${leftProcessed.x >= 0 ? '+' : ''}${leftProcessed.x.toFixed(4)}  Y: ${leftProcessed.y >= 0 ? '+' : ''}${leftProcessed.y.toFixed(4)}`;
    updateDriftBadge(lsDrift, leftStickBench.correctedDriftDist, leftStickBench.rawDriftDist, leftProcessed.stutterFixed);
    lsRawDrift.textContent = `Raw: ${(leftStickBench.rawDriftDist * 100).toFixed(1)}%`;

    // Right Stick UI
    rsAvgError.textContent = `${rightStickBench.avgError.toFixed(2)}%`;
    rsMaxError.textContent = `${rightStickBench.maxError.toFixed(2)}%`;
    rsCoverage.textContent = `Cov: ${rightStickBench.coveragePercentage}%`;
    rsCoords.textContent = `X: ${rightProcessed.x >= 0 ? '+' : ''}${rightProcessed.x.toFixed(4)}  Y: ${rightProcessed.y >= 0 ? '+' : ''}${rightProcessed.y.toFixed(4)}`;
    updateDriftBadge(rsDrift, rightStickBench.correctedDriftDist, rightStickBench.rawDriftDist, rightProcessed.stutterFixed);
    rsRawDrift.textContent = `Raw: ${(rightStickBench.rawDriftDist * 100).toFixed(1)}%`;

    // Polling UI
    currentHzEl.textContent = pollingBench.currentHz;
    avgHzEl.textContent = pollingBench.avgHz;
    latencyEl.textContent = pollingBench.latencyMs;


    // Raw Tables if inspector open
    if (inspectorSection.style.display !== 'none') {
      updateRawTables(gamepad);
    }
  });

  function updateDriftBadge(el, correctedDrift, rawDrift, stutterFixed = false) {
    if (smoothingEngine.curveType === 'off') {
      const rawPct = rawDrift * 100;
      el.textContent = `Raw Drift: ${rawPct.toFixed(2)}%`;
      if (rawPct < 3.5) {
        el.className = 'status-badge badge-good';
      } else if (rawPct < 8.0) {
        el.className = 'status-badge badge-warn';
      } else {
        el.className = 'status-badge badge-danger';
      }
      return;
    }

    if (stutterFixed) {
      el.textContent = `Stutter Bridged!`;
      el.className = 'status-badge badge-warn';
      return;
    }
    const corrPct = correctedDrift * 100;
    const rawPct = rawDrift * 100;
    if (corrPct === 0 && rawPct > 0.5) {
      el.textContent = `Drift: 0.00% (Clean)`;
      el.className = 'status-badge badge-good';
    } else if (corrPct < 3.5) {
      el.textContent = `Drift: ${corrPct.toFixed(2)}%`;
      el.className = 'status-badge badge-good';
    } else if (corrPct < 8.0) {
      el.textContent = `Drift: ${corrPct.toFixed(2)}%`;
      el.className = 'status-badge badge-warn';
    } else {
      el.textContent = `Drift: ${corrPct.toFixed(2)}%`;
      el.className = 'status-badge badge-danger';
    }
  }

  function updateControllerDropdown(gamepads, activeIndex) {
    controllerSelect.innerHTML = '';
    if (gamepads.length === 0) {
      const opt = document.createElement('option');
      opt.textContent = 'No Controllers';
      controllerSelect.appendChild(opt);
      return;
    }

    gamepads.forEach(gp => {
      const opt = document.createElement('option');
      opt.value = gp.index;
      const baseName = gp.id.split('(')[0].trim().slice(0, 24);
      if (currentAppMode === 'fix' && virtualActive && slotMap.virtual !== null && gp.index === slotMap.virtual) {
        opt.textContent = 'Virtual Controller (Fix Active)';
      } else {
        opt.textContent = baseName || `Controller ${gp.index + 1}`;
      }
      if (gp.index === activeIndex) opt.selected = true;
      controllerSelect.appendChild(opt);
    });
  }

  function showDashboard(hasController) {
    if (currentAppMode === 'selection') {
      if (modeSelectionPanel) modeSelectionPanel.style.display = 'flex';
      if (dashboardContent) dashboardContent.style.display = 'none';
      if (noControllerBanner) noControllerBanner.style.display = 'none';
      if (btnSwitchMode) btnSwitchMode.style.display = 'none';
      if (segmentedControl) {
        segmentedControl.style.setProperty('display', 'none', 'important');
        segmentedControl.classList.add('hidden');
      }
      if (themeSwitcherWrapper) themeSwitcherWrapper.style.display = 'inline-block';
      return;
    }

    if (modeSelectionPanel) modeSelectionPanel.style.display = 'none';
    if (btnSwitchMode) btnSwitchMode.style.display = 'inline-flex';
    if (segmentedControl) {
      segmentedControl.style.setProperty('display', 'flex', 'important');
      segmentedControl.classList.remove('hidden');
    }
    if (themeSwitcherWrapper) themeSwitcherWrapper.style.display = 'none';
    if (themeMenu) themeMenu.style.display = 'none';

    if (hasController) {
      noControllerBanner.style.display = 'none';
      dashboardContent.style.display = 'grid';
      setTimeout(() => {
        leftStickBench.setupCanvas();
        rightStickBench.setupCanvas();
      }, 50);
    } else {
      noControllerBanner.style.display = 'flex';
      dashboardContent.style.display = 'none';
      inspectorSection.style.display = 'none';
    }
  }

  function updateRawTables(gamepad) {
    if (buttonsTableBody.children.length !== gamepad.buttons.length) {
      buttonsTableBody.innerHTML = '';
      for (let i = 0; i < gamepad.buttons.length; i++) {
        const row = document.createElement('tr');
        row.id = `btn-row-${i}`;
        const name = buttonNames[i] || `B${i}`;
        row.innerHTML = `
          <td><strong>B${i}</strong> <span class="dim">${name}</span></td>
          <td class="btn-state-cell mono">Rel</td>
          <td class="btn-val-cell mono">0.00</td>
          <td>
            <div class="meter-bar-container">
              <div class="meter-bar btn-meter-fill" style="width: 0%"></div>
            </div>
          </td>
        `;
        buttonsTableBody.appendChild(row);
      }
    }

    for (let i = 0; i < gamepad.buttons.length; i++) {
      const b = gamepad.buttons[i];
      const row = document.getElementById(`btn-row-${i}`);
      if (row) {
        const stateCell = row.querySelector('.btn-state-cell');
        const valCell = row.querySelector('.btn-val-cell');
        const meterFill = row.querySelector('.btn-meter-fill');

        if (b.pressed) {
          row.classList.add('active-row');
          stateCell.textContent = 'ACT';
          stateCell.style.color = '#10b981';
        } else {
          row.classList.remove('active-row');
          stateCell.textContent = 'Rel';
          stateCell.style.color = '#64748b';
        }

        valCell.textContent = b.value.toFixed(2);
        meterFill.style.width = `${(b.value * 100).toFixed(0)}%`;
      }
    }

    if (axesTableBody.children.length !== gamepad.axes.length) {
      axesTableBody.innerHTML = '';
      for (let i = 0; i < gamepad.axes.length; i++) {
        const row = document.createElement('tr');
        row.id = `axis-row-${i}`;
        row.innerHTML = `
          <td><strong>Axis ${i}</strong></td>
          <td class="axis-val-cell mono">0.000</td>
          <td>
            <div class="bipolar-meter-container">
              <div class="bipolar-center-line"></div>
              <div class="bipolar-bar axis-meter-fill"></div>
            </div>
          </td>
        `;
        axesTableBody.appendChild(row);
      }
    }

    for (let i = 0; i < gamepad.axes.length; i++) {
      const val = gamepad.axes[i] || 0;
      const row = document.getElementById(`axis-row-${i}`);
      if (row) {
        const valCell = row.querySelector('.axis-val-cell');
        const bar = row.querySelector('.axis-meter-fill');
        valCell.textContent = `${val >= 0 ? '+' : ''}${val.toFixed(3)}`;

        if (val >= 0) {
          bar.style.left = '50%';
          bar.style.width = `${(val * 50).toFixed(1)}%`;
          bar.style.backgroundColor = '#38bdf8';
        } else {
          const w = Math.abs(val) * 50;
          bar.style.left = `${(50 - w).toFixed(1)}%`;
          bar.style.width = `${w.toFixed(1)}%`;
          bar.style.backgroundColor = '#f59e0b';
        }
      }
    }
  }

  // Start in Mode Selection view
  enterMode('selection');
});
