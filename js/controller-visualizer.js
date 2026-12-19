// Visual Interactive Gamepad Controller Renderer - Authentic DualShock, Xbox & Switch Hardware Models
class ControllerVisualizer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.layout = 'xbox'; // 'xbox', 'playstation', 'nintendo'
    this.initSvg();
  }

  setLayout(layout) {
    if (layout === 'xbox' || layout === 'playstation' || layout === 'nintendo') {
      this.layout = layout;
      this.renderCurrentLayout();
    }
  }

  initSvg() {
    if (!this.container) return;
    this.renderCurrentLayout();
  }

  renderCurrentLayout() {
    if (!this.container) return;

    if (this.layout === 'playstation') {
      this.renderDualShock();
    } else if (this.layout === 'nintendo') {
      this.renderSwitchPro();
    } else {
      this.renderXbox();
    }
    this.cacheElements();
  }

  // ==========================================
  // 1. AUTHENTIC DUALSHOCK 4 / PS CONTROLLER
  // ==========================================
  renderDualShock() {
    this.container.innerHTML = `
      <svg id="gamepad-svg" viewBox="0 0 680 400" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ps-chassis" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1c2230" />
            <stop offset="45%" stop-color="#121722" />
            <stop offset="100%" stop-color="#090d14" />
          </linearGradient>

          <linearGradient id="ps-horn-l" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#242d40" />
            <stop offset="100%" stop-color="#0a0e16" />
          </linearGradient>
          <linearGradient id="ps-horn-r" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#242d40" />
            <stop offset="100%" stop-color="#0a0e16" />
          </linearGradient>

          <linearGradient id="ps-touchpad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#151a24" />
            <stop offset="100%" stop-color="#0c1017" />
          </linearGradient>

          <linearGradient id="neon-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#00f2fe" />
            <stop offset="100%" stop-color="#38bdf8" />
          </linearGradient>

          <linearGradient id="controller-glass-chassis" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.08)" />
            <stop offset="35%" stop-color="rgba(255, 255, 255, 0.02)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.22)" />
          </linearGradient>

          <linearGradient id="glass-specular-reflection" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14" />
            <stop offset="35%" stop-color="#ffffff" stop-opacity="0.03" />
            <stop offset="65%" stop-color="#ffffff" stop-opacity="0" />
          </linearGradient>

          <radialGradient id="stick-cap-glass" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.18)" />
            <stop offset="55%" stop-color="rgba(255, 255, 255, 0.05)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.55)" />
          </radialGradient>

          <linearGradient id="controller-glass-chassis" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.08)" />
            <stop offset="35%" stop-color="rgba(255, 255, 255, 0.02)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.22)" />
          </linearGradient>

          <linearGradient id="glass-specular-reflection" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14" />
            <stop offset="35%" stop-color="#ffffff" stop-opacity="0.03" />
            <stop offset="65%" stop-color="#ffffff" stop-opacity="0" />
          </linearGradient>

          <radialGradient id="stick-cap-glass" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.18)" />
            <stop offset="55%" stop-color="rgba(255, 255, 255, 0.05)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.55)" />
          </radialGradient>

          <radialGradient id="stick-well" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#06090e" />
            <stop offset="85%" stop-color="#131924" />
            <stop offset="100%" stop-color="#232e42" />
          </radialGradient>

          <radialGradient id="stick-cap" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#3e4c66" />
            <stop offset="70%" stop-color="#1c2434" />
            <stop offset="100%" stop-color="#101520" />
          </radialGradient>

          <filter id="glow-led" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="glow-btn" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="body-shadow" x="-5%" y="-5%" width="110%" height="115%">
            <feDropShadow dx="0" dy="12" stdDeviation="15" flood-color="#000000" flood-opacity="0.6"/>
          </filter>
        </defs>

        <!-- Triggers (L2 / R2) & Bumpers (L1 / R1) -->
        <g id="triggers-group">
          <!-- L2 -->
          <g id="group-lt">
            <rect id="bg-lt" x="145" y="24" width="85" height="26" rx="13" fill="#0d111a" stroke="#253047" stroke-width="1.5"/>
            <rect id="fill-lt" x="145" y="24" width="0" height="26" rx="13" fill="url(#neon-cyan)" opacity="0.9"/>
            <text id="label-lt" x="187" y="41" fill="#94a3b8" stroke="none" font-size="11" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">L2 0%</text>
          </g>
          <!-- R2 -->
          <g id="group-rt">
            <rect id="bg-rt" x="450" y="24" width="85" height="26" rx="13" fill="#0d111a" stroke="#253047" stroke-width="1.5"/>
            <rect id="fill-rt" x="450" y="24" width="0" height="26" rx="13" fill="url(#neon-cyan)" opacity="0.9"/>
            <text id="label-rt" x="492" y="41" fill="#94a3b8" stroke="none" font-size="11" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">R2 0%</text>
          </g>
          <!-- L1 -->
          <rect id="btn-lb" x="148" y="58" width="78" height="15" rx="8" fill="#141a27" stroke="#2b3851" stroke-width="1.2"/>
          <text id="label-lb" x="187" y="70" fill="#94a3b8" stroke="none" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">L1</text>
          <!-- R1 -->
          <rect id="btn-rb" x="454" y="58" width="78" height="15" rx="8" fill="#141a27" stroke="#2b3851" stroke-width="1.2"/>
          <text id="label-rb" x="493" y="70" fill="#94a3b8" stroke="none" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">R1</text>
        </g>

        <!-- Authentic DualShock 4 Chassis (Iconic Cylindrical Horns) -->
        <g id="controller-body">
          <path d="M 210,78
                   C 260,78 275,98 340,98
                   C 405,98 420,78 470,78
                   C 530,78 575,108 595,160
                   C 615,220 595,320 560,375
                   C 535,405 490,375 465,335
                   C 445,300 435,275 395,275
                   C 365,275 355,290 340,290
                   C 325,290 315,275 285,275
                   C 245,275 235,300 215,335
                   C 190,375 145,405 120,375
                   C 85,320 65,220 85,160
                   C 105,108 150,78 210,78 Z"
                class="controller-chassis-path" fill="url(#controller-glass-chassis)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5" />
          <!-- Specular top reflection -->
          <path id="controller-glass-sheen" d="M 210,78 C 260,78 275,98 340,98 C 405,98 420,78 470,78 C 525,78 565,106 585,155 C 525,120 445,110 340,110 C 235,110 155,120 95,155 C 115,106 155,78 210,78 Z" fill="url(#glass-specular-reflection)" pointer-events="none" />
        </g>

        <!-- DualShock Clean Frosted Glass Touchpad (Clean Like Xbox, No Glowing Border) -->
        <g id="ps-touchpad-group">
          <!-- Clean outer contour -->
          <path d="M 276,104 L 404,104 C 408,104 412,108 411,113 L 398,168 C 396,173 391,176 386,176 L 294,176 C 289,176 284,173 282,168 L 269,113 C 268,108 272,104 276,104 Z"
                fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1.2"/>
          
          <!-- Subtle inner plate -->
          <path d="M 278,107 L 402,107 L 390,166 L 290,166 Z" fill="rgba(255, 255, 255, 0.02)" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1"/>
        </g>

        <!-- Share (Create) & Options (Slim Vertical Pills) -->
        <rect id="btn-back" x="252" y="120" width="13" height="20" rx="4" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2" cursor="pointer"/>
        <text x="258" y="115" fill="#94a3b8" font-size="8" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">SHARE</text>

        <rect id="btn-start" x="415" y="120" width="13" height="20" rx="4" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2" cursor="pointer"/>
        <text x="421" y="115" fill="#94a3b8" font-size="8" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">OPTIONS</text>

        <!-- Center Speaker Grill Dots -->
        <g opacity="0.35">
          <circle cx="335" cy="190" r="1.5" fill="#fff"/>
          <circle cx="340" cy="190" r="1.5" fill="#fff"/>
          <circle cx="345" cy="190" r="1.5" fill="#fff"/>
          <circle cx="337" cy="195" r="1.5" fill="#fff"/>
          <circle cx="343" cy="195" r="1.5" fill="#fff"/>
        </g>

        <!-- PS Home Button (Lower Center) -->
        <circle id="btn-guide" cx="340" cy="225" r="14" fill="#0b0e15" stroke="#38bdf8" stroke-width="1.6" cursor="pointer"/>
        <text x="340" y="229" fill="#38bdf8" font-size="10" font-family="-apple-system, sans-serif" font-weight="900" text-anchor="middle">PS</text>

        <!-- ================= TOP-LEFT: DUALSHOCK SEGMENTED D-PAD ================= -->
        <!-- Center at (205, 175) -->
        <g id="dpad-group">
          <!-- Circular recessed base -->
          <circle cx="205" cy="175" r="39" fill="#0b0f17" stroke="#1d2638" stroke-width="1.5"/>
          
          <!-- Up Direction Button -->
          <path id="btn-dpad-up" d="M 194,142 H 216 V 162 H 194 Z" rx="3" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <polygon points="205,146 199,155 211,155" fill="#94a3b8"/>

          <!-- Down Direction Button -->
          <path id="btn-dpad-down" d="M 194,188 H 216 V 208 H 194 Z" rx="3" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <polygon points="205,204 199,195 211,195" fill="#94a3b8"/>

          <!-- Left Direction Button -->
          <path id="btn-dpad-left" d="M 172,164 H 192 V 186 H 172 Z" rx="3" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <polygon points="176,175 185,169 185,181" fill="#94a3b8"/>

          <!-- Right Direction Button -->
          <path id="btn-dpad-right" d="M 218,164 H 238 V 186 H 218 Z" rx="3" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <polygon points="234,175 225,169 225,181" fill="#94a3b8"/>

          <!-- Center Pivot Void -->
          <circle cx="205" cy="175" r="7" fill="rgba(255, 255, 255, 0.05)"/>
        </g>

        <!-- ================= TOP-RIGHT: DUALSHOCK ACTION BUTTONS ================= -->
        <!-- Center at (475, 175) with VIBRANT PURE VECTOR ICONS -->
        <g id="face-buttons-group">
          <circle cx="475" cy="175" r="42" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.18)" stroke-width="1.2"/>

          <!-- CROSS (Bottom) - at (475, 206) - Electric Blue -->
          <g id="btn-b0-group" cursor="pointer">
            <circle id="btn-b0" cx="475" cy="206" r="14" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <line x1="470" y1="201" x2="480" y2="211" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
            <line x1="480" y1="201" x2="470" y2="211" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
          </g>

          <!-- CIRCLE (Right) - at (506, 175) - Coral Red -->
          <g id="btn-b1-group" cursor="pointer">
            <circle id="btn-b1" cx="506" cy="175" r="14" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <circle cx="506" cy="175" r="5.5" fill="none" stroke="#ef4444" stroke-width="2.6"/>
          </g>

          <!-- SQUARE (Left) - at (444, 175) - Neon Pink -->
          <g id="btn-b2-group" cursor="pointer">
            <circle id="btn-b2" cx="444" cy="175" r="14" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <rect x="439" y="170" width="10" height="10" rx="1.5" fill="none" stroke="#ec4899" stroke-width="2.6"/>
          </g>

          <!-- TRIANGLE (Top) - at (475, 144) - Bright Emerald -->
          <g id="btn-b3-group" cursor="pointer">
            <circle id="btn-b3" cx="475" cy="144" r="14" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <polygon points="475,138 469,149 481,149" fill="none" stroke="#10b981" stroke-width="2.6" stroke-linejoin="round"/>
          </g>
        </g>

        <!-- ================= SYMMETRICAL TWIN THUMBSTICKS ================= -->
        <!-- DualShock Left Stick sitting symmetrically at (270, 260) -->
        <g id="stick-left-container" transform="translate(270, 260)">
          <circle cx="0" cy="0" r="34" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.16)" stroke-width="1.5"/>
          <g id="stick-left-cap" transform="translate(0, 0)">
            <circle id="stick-left-circle" cx="0" cy="0" r="23" fill="url(#stick-cap-glass)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="14" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="1.2"/>
            <text id="label-l3" x="0" y="3.5" fill="#94a3b8" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">L3</text>
          </g>
        </g>

        <!-- DualShock Right Stick sitting symmetrically at (410, 260) -->
        <g id="stick-right-container" transform="translate(410, 260)">
          <circle cx="0" cy="0" r="34" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.16)" stroke-width="1.5"/>
          <g id="stick-right-cap" transform="translate(0, 0)">
            <circle id="stick-right-circle" cx="0" cy="0" r="23" fill="url(#stick-cap-glass)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="14" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="1.2"/>
            <text id="label-r3" x="0" y="3.5" fill="#94a3b8" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">R3</text>
          </g>
        </g>
      </svg>
    `;
  }

  // ==========================================
  // 2. AUTHENTIC XBOX WIRELESS CONTROLLER
  // ==========================================
  renderXbox() {
    this.container.innerHTML = `
      <svg id="gamepad-svg" viewBox="0 0 680 400" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="xbox-chassis" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#18202d" />
            <stop offset="50%" stop-color="#10151f" />
            <stop offset="100%" stop-color="#070a0f" />
          </linearGradient>

          <linearGradient id="xbox-grip-l" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#20293b" />
            <stop offset="100%" stop-color="#0a0e16" />
          </linearGradient>
          <linearGradient id="xbox-grip-r" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#20293b" />
            <stop offset="100%" stop-color="#0a0e16" />
          </linearGradient>

          <linearGradient id="neon-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#00f2fe" />
            <stop offset="100%" stop-color="#38bdf8" />
          </linearGradient>

          <linearGradient id="controller-glass-chassis" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.08)" />
            <stop offset="35%" stop-color="rgba(255, 255, 255, 0.02)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.22)" />
          </linearGradient>

          <linearGradient id="glass-specular-reflection" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14" />
            <stop offset="35%" stop-color="#ffffff" stop-opacity="0.03" />
            <stop offset="65%" stop-color="#ffffff" stop-opacity="0" />
          </linearGradient>

          <radialGradient id="stick-cap-glass" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="rgba(255, 255, 255, 0.18)" />
            <stop offset="55%" stop-color="rgba(255, 255, 255, 0.05)" />
            <stop offset="100%" stop-color="rgba(var(--bg-panel-rgb), 0.55)" />
          </radialGradient>

          <radialGradient id="stick-well" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#06090e" />
            <stop offset="85%" stop-color="#131924" />
            <stop offset="100%" stop-color="#232e42" />
          </radialGradient>

          <filter id="glow-cyan" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="body-shadow" x="-5%" y="-5%" width="110%" height="115%">
            <feDropShadow dx="0" dy="12" stdDeviation="15" flood-color="#000000" flood-opacity="0.6"/>
          </filter>
        </defs>

        <!-- Triggers (LT / RT) -->
        <g id="triggers-group">
          <!-- LT -->
          <g id="group-lt">
            <rect id="bg-lt" x="145" y="24" width="85" height="26" rx="13" fill="rgba(255, 255, 255, 0.05)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1.2"/>
            <rect id="fill-lt" x="145" y="24" width="0" height="26" rx="13" fill="url(#neon-cyan)" opacity="0.9"/>
            <text id="label-lt" x="187" y="41" fill="#94a3b8" stroke="none" font-size="11" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">LT 0%</text>
          </g>
          <!-- RT -->
          <g id="group-rt">
            <rect id="bg-rt" x="450" y="24" width="85" height="26" rx="13" fill="rgba(255, 255, 255, 0.05)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1.2"/>
            <rect id="fill-rt" x="450" y="24" width="0" height="26" rx="13" fill="url(#neon-cyan)" opacity="0.9"/>
            <text id="label-rt" x="492" y="41" fill="#94a3b8" stroke="none" font-size="11" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">RT 0%</text>
          </g>
          <!-- LB -->
          <rect id="btn-lb" x="148" y="58" width="78" height="16" rx="8" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <text id="label-lb" x="187" y="70" fill="#94a3b8" stroke="none" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">LB</text>
          <!-- RB -->
          <rect id="btn-rb" x="454" y="58" width="78" height="16" rx="8" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.2"/>
          <text id="label-rb" x="493" y="70" fill="#94a3b8" stroke="none" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">RB</text>
        </g>

        <!-- Authentic Xbox Series / One Chassis (Slanted Shoulders, Wide Chunky Grips) -->
        <g id="controller-body">
          <path d="M 215,80
                   C 265,80 295,95 340,95
                   C 385,95 415,80 465,80
                   C 535,80 580,115 602,175
                   C 625,245 595,345 545,370
                   C 490,395 450,340 415,295
                   C 380,255 300,255 265,295
                   C 230,340 190,395 135,370
                   C 85,345 55,245 78,175
                   C 100,115 145,80 215,80 Z"
                class="controller-chassis-path" fill="url(#controller-glass-chassis)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5" />
          <!-- Specular top reflection -->
          <path id="controller-glass-sheen" d="M 215,80 C 265,80 295,95 340,95 C 385,95 415,80 465,80 C 530,80 570,112 590,165 C 530,125 450,110 340,110 C 230,110 150,125 90,165 C 110,112 150,80 215,80 Z" fill="url(#glass-specular-reflection)" pointer-events="none" />
        </g>

        <!-- Xbox Center Deck (Authentic Xbox Nexus Jewel & Buttons) -->
        <g id="xbox-center-deck">
          <!-- Outer bevel well -->
          <circle cx="340" cy="118" r="18" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.18)" stroke-width="1.4"/>
          <!-- Xbox Guide Dome Button (Dark metallic, no glow by default) -->
          <g id="btn-guide" cursor="pointer" data-default-fill="rgba(255, 255, 255, 0.08)" data-default-stroke="rgba(255, 255, 255, 0.25)">
            <circle id="btn-guide-base" cx="340" cy="118" r="14.5" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.4"/>
            <!-- Authentic Xbox Stylized X Ribbons (matte slate-gray by default, lights up on press) -->
            <path id="xbox-symbol-l" d="M 332.5,110.5 C 335.5,114.5 336.5,118.5 332.5,124" fill="none" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
            <path id="xbox-symbol-r" d="M 347.5,110.5 C 344.5,114.5 343.5,118.5 347.5,124" fill="none" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
            <path id="xbox-symbol-t" d="M 334.5,111.8 C 337.5,114.8 342.5,114.8 345.5,111.8" fill="none" stroke="#94a3b8" stroke-width="2.0" stroke-linecap="round"/>
            <path id="xbox-symbol-b" d="M 334.8,123 C 337.5,120.2 342.5,120.2 345.2,123" fill="none" stroke="#94a3b8" stroke-width="2.0" stroke-linecap="round"/>
          </g>

          <!-- View / Back Button (Left) -->
          <circle id="btn-back" cx="295" cy="155" r="11" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.4" cursor="pointer"/>
          <rect x="291" y="151" width="5" height="5" rx="1" fill="none" stroke="#cbd5e1" stroke-width="1.2"/>
          <rect x="294" y="154" width="5" height="5" rx="1" fill="none" stroke="#cbd5e1" stroke-width="1.2"/>

          <!-- Menu / Start Button (Right) -->
          <circle id="btn-start" cx="385" cy="155" r="11" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.4" cursor="pointer"/>
          <line x1="380" y1="152" x2="390" y2="152" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>
          <line x1="380" y1="155" x2="390" y2="155" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>
          <line x1="380" y1="158" x2="390" y2="158" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>

          <!-- Modern Xbox Series Share Button -->
          <circle cx="340" cy="165" r="7" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.2"/>
          <path d="M 340,162 L 340,167 M 338,164 L 340,162 L 342,164" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <!-- ================= TOP-LEFT: XBOX LEFT STICK ================= -->
        <g id="stick-left-container" transform="translate(210, 180)">
          <circle cx="0" cy="0" r="34" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.16)" stroke-width="1.5"/>
          <g id="stick-left-cap" transform="translate(0, 0)">
            <circle id="stick-left-circle" cx="0" cy="0" r="23" fill="url(#stick-cap-glass)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="14" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="1.2"/>
            <text id="label-l3" x="0" y="3.5" fill="#94a3b8" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">L3</text>
          </g>
        </g>

        <!-- ================= BOTTOM-LEFT: XBOX METALLIC HYBRID D-PAD ================= -->
        <g id="dpad-group">
          <!-- Circular dish well -->
          <circle cx="265" cy="255" r="36" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.18)" stroke-width="1.2"/>
          
          <path d="M 253,227 H 277 V 243 H 293 V 267 H 277 V 283 H 253 V 267 H 237 V 243 H 253 Z" 
                fill="rgba(255, 255, 255, 0.06)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1.5"/>
          
          <!-- Up -->
          <path id="btn-dpad-up" d="M 254,228 H 276 V 242 H 254 Z" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)"/>
          <polygon points="265,232 259,240 271,240" fill="#94a3b8"/>

          <!-- Down -->
          <path id="btn-dpad-down" d="M 254,268 H 276 V 282 H 254 Z" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)"/>
          <polygon points="265,278 259,270 271,270" fill="#94a3b8"/>

          <!-- Left -->
          <path id="btn-dpad-left" d="M 238,244 H 252 V 266 H 238 Z" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)"/>
          <polygon points="242,255 250,249 250,261" fill="#94a3b8"/>

          <!-- Right -->
          <path id="btn-dpad-right" d="M 278,244 H 292 V 266 H 278 Z" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)"/>
          <polygon points="288,255 280,249 280,261" fill="#94a3b8"/>

          <circle cx="265" cy="255" r="6" fill="rgba(255, 255, 255, 0.05)"/>
        </g>

        <!-- ================= BOTTOM-RIGHT: XBOX RIGHT STICK ================= -->
        <g id="stick-right-container" transform="translate(415, 255)">
          <circle cx="0" cy="0" r="34" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.16)" stroke-width="1.5"/>
          <g id="stick-right-cap" transform="translate(0, 0)">
            <circle id="stick-right-circle" cx="0" cy="0" r="23" fill="url(#stick-cap-glass)" stroke="rgba(255, 255, 255, 0.28)" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="14" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="1.2"/>
            <text id="label-r3" x="0" y="3.5" fill="#94a3b8" font-size="9" font-family="-apple-system, sans-serif" font-weight="700" text-anchor="middle">R3</text>
          </g>
        </g>

        <!-- ================= TOP-RIGHT: XBOX A, B, X, Y BUTTONS ================= -->
        <g id="face-buttons-group">
          <circle cx="470" cy="180" r="42" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.18)" stroke-width="1.2"/>

          <!-- A (Green) - at (470, 208) -->
          <g id="btn-b0-group" cursor="pointer">
            <circle id="btn-b0" cx="470" cy="208" r="13" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <text id="label-b0" x="470" y="213" fill="#10b981" font-size="13" font-family="-apple-system, sans-serif" font-weight="900" text-anchor="middle">A</text>
          </g>

          <!-- B (Red) - at (498, 180) -->
          <g id="btn-b1-group" cursor="pointer">
            <circle id="btn-b1" cx="498" cy="180" r="13" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <text id="label-b1" x="498" y="185" fill="#ef4444" font-size="13" font-family="-apple-system, sans-serif" font-weight="900" text-anchor="middle">B</text>
          </g>

          <!-- X (Blue) - at (442, 180) -->
          <g id="btn-b2-group" cursor="pointer">
            <circle id="btn-b2" cx="442" cy="180" r="13" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <text id="label-b2" x="442" y="185" fill="#00d2ff" font-size="13" font-family="-apple-system, sans-serif" font-weight="900" text-anchor="middle">X</text>
          </g>

          <!-- Y (Yellow) - at (470, 152) -->
          <g id="btn-b3-group" cursor="pointer">
            <circle id="btn-b3" cx="470" cy="152" r="13" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.5"/>
            <text id="label-b3" x="470" y="157" fill="#f59e0b" font-size="13" font-family="-apple-system, sans-serif" font-weight="900" text-anchor="middle">Y</text>
          </g>
        </g>
      </svg>
    `;
  }

  // ==========================================
  // 3. NINTENDO SWITCH PRO CONTROLLER
  // ==========================================
  renderSwitchPro() {
    this.renderXbox(); // Uses asymmetric layout with Switch button labels
    const labelB0 = document.getElementById('label-b0');
    const labelB1 = document.getElementById('label-b1');
    const labelB2 = document.getElementById('label-b2');
    const labelB3 = document.getElementById('label-b3');
    if (labelB0) {
      labelB0.textContent = 'B';
      labelB1.textContent = 'A';
      labelB2.textContent = 'Y';
      labelB3.textContent = 'X';
    }
  }

  cacheElements() {
    if (!this.container) return;
    const c = this.container;
    this.elements = {
      body: c.querySelector('#controller-body'),
      btnB0: c.querySelector('#btn-b0'),
      btnB1: c.querySelector('#btn-b1'),
      btnB2: c.querySelector('#btn-b2'),
      btnB3: c.querySelector('#btn-b3'),

      btnLb: c.querySelector('#btn-lb'),
      btnRb: c.querySelector('#btn-rb'),
      fillLt: c.querySelector('#fill-lt'),
      fillRt: c.querySelector('#fill-rt'),
      labelLt: c.querySelector('#label-lt'),
      labelRt: c.querySelector('#label-rt'),
      labelLb: c.querySelector('#label-lb'),
      labelRb: c.querySelector('#label-rb'),

      btnBack: c.querySelector('#btn-back'),
      btnStart: c.querySelector('#btn-start'),
      btnGuide: c.querySelector('#btn-guide'),

      dpadUp: c.querySelector('#btn-dpad-up'),
      dpadDown: c.querySelector('#btn-dpad-down'),
      dpadLeft: c.querySelector('#btn-dpad-left'),
      dpadRight: c.querySelector('#btn-dpad-right'),

      stickLeftCap: c.querySelector('#stick-left-cap'),
      stickLeftCircle: c.querySelector('#stick-left-circle'),
      stickRightCap: c.querySelector('#stick-right-cap'),
      stickRightCircle: c.querySelector('#stick-right-circle')
    };
  }

  setButtonActive(el, active, activeColor = '#38bdf8') {
    if (!el) return;

    // Safety guard: Never apply button stroke or drop-shadow filter to a <g> group or <text>
    if (el.tagName && el.tagName.toLowerCase() === 'g') {
      const shape = el.querySelector('rect, circle, path');
      if (shape) el = shape;
      else return;
    }
    if (el.tagName && el.tagName.toLowerCase() === 'text') return;

    if (!el.hasAttribute('data-default-stroke')) {
      el.setAttribute('data-default-stroke', el.getAttribute('stroke') || '#28354c');
    }
    if (!el.hasAttribute('data-default-sw')) {
      el.setAttribute('data-default-sw', el.getAttribute('stroke-width') || '1.2');
    }
    if (!el.hasAttribute('data-default-fill')) {
      el.setAttribute('data-default-fill', el.getAttribute('fill') || (el.tagName === 'circle' ? '#141a27' : '#182030'));
    }

    if (active) {
      // EDGE GLOW ONLY: keep the interior fill dark, illuminate only the outer border/edge
      el.setAttribute('fill', el.getAttribute('data-default-fill'));
      el.setAttribute('stroke', activeColor);
      el.setAttribute('stroke-width', '2.5');
      el.style.filter = `drop-shadow(0 0 6px ${activeColor})`;
    } else {
      el.style.filter = '';
      el.removeAttribute('filter');
      el.setAttribute('fill', el.getAttribute('data-default-fill'));
      el.setAttribute('stroke', el.getAttribute('data-default-stroke'));
      el.setAttribute('stroke-width', el.getAttribute('data-default-sw'));
    }
  }

  update(gamepad, leftStickOverride = null, rightStickOverride = null) {
    if (!gamepad || !this.elements.btnB0) return;

    const b = gamepad.buttons;
    const a = gamepad.axes;

    // Face buttons
    this.setButtonActive(this.elements.btnB0, b[0]?.pressed, '#10b981');
    this.setButtonActive(this.elements.btnB1, b[1]?.pressed, '#ef4444');
    this.setButtonActive(this.elements.btnB2, b[2]?.pressed, '#38bdf8');
    this.setButtonActive(this.elements.btnB3, b[3]?.pressed, '#f59e0b');

    // Bumpers
    this.setButtonActive(this.elements.btnLb, b[4]?.pressed, '#6366f1');
    this.setButtonActive(this.elements.btnRb, b[5]?.pressed, '#6366f1');

    // Triggers (Analog values)
    const valLt = b[6] ? b[6].value : 0;
    const valRt = b[7] ? b[7].value : 0;

    const prefixLt = this.layout === 'playstation' ? 'L2' : 'LT';
    const prefixRt = this.layout === 'playstation' ? 'R2' : 'RT';

    if (this.elements.fillLt) {
      this.elements.fillLt.setAttribute('width', (valLt * 85).toFixed(1));
      this.elements.labelLt.textContent = `${prefixLt} ${(valLt * 100).toFixed(0)}%`;
    }

    if (this.elements.fillRt) {
      this.elements.fillRt.setAttribute('width', (valRt * 85).toFixed(1));
      this.elements.labelRt.textContent = `${prefixRt} ${(valRt * 100).toFixed(0)}%`;
    }

    // Center buttons: Back (8), Start (9), Guide (16)
    this.setButtonActive(this.elements.btnBack, b[8]?.pressed, '#a855f7');
    this.setButtonActive(this.elements.btnStart, b[9]?.pressed, '#a855f7');
    
    // Guide button - authentic Xbox/PS glow ONLY when pressed
    const isGuidePressed = b[16]?.pressed;
    const guideBase = this.container.querySelector('#btn-guide-base');
    if (guideBase) {
      if (isGuidePressed) {
        guideBase.setAttribute('fill', '#ffffff');
        guideBase.setAttribute('stroke', '#10b981');
        guideBase.setAttribute('filter', 'drop-shadow(0 0 12px #10b981)');
        this.container.querySelectorAll('#xbox-symbol-l, #xbox-symbol-r, #xbox-symbol-t, #xbox-symbol-b').forEach(p => p.setAttribute('stroke', '#101520'));
      } else {
        guideBase.setAttribute('fill', '#121722');
        guideBase.setAttribute('stroke', '#28364d');
        guideBase.removeAttribute('filter');
        this.container.querySelectorAll('#xbox-symbol-l, #xbox-symbol-r, #xbox-symbol-t, #xbox-symbol-b').forEach(p => p.setAttribute('stroke', '#52617a'));
      }
    } else {
      this.setButtonActive(this.elements.btnGuide, isGuidePressed, '#38bdf8');
    }

    // D-Pad: Up (12), Down (13), Left (14), Right (15)
    this.setButtonActive(this.elements.dpadUp, b[12]?.pressed, '#06b6d4');
    this.setButtonActive(this.elements.dpadDown, b[13]?.pressed, '#06b6d4');
    this.setButtonActive(this.elements.dpadLeft, b[14]?.pressed, '#06b6d4');
    this.setButtonActive(this.elements.dpadRight, b[15]?.pressed, '#06b6d4');

    // Left Stick (Axes 0, 1) & L3 (10)
    const rawLx = leftStickOverride ? leftStickOverride.x : (a[0] || 0);
    const rawLy = leftStickOverride ? leftStickOverride.y : (a[1] || 0);
    const lx = rawLx * 15;
    const ly = rawLy * 15;
    if (this.elements.stickLeftCap) {
      this.elements.stickLeftCap.setAttribute('transform', `translate(${lx.toFixed(1)}, ${ly.toFixed(1)})`);
      if (b[10]?.pressed) {
        this.elements.stickLeftCircle.setAttribute('fill', 'url(#stick-cap)');
        this.elements.stickLeftCircle.setAttribute('stroke', '#6366f1');
        this.elements.stickLeftCircle.setAttribute('stroke-width', '2.5');
        this.elements.stickLeftCircle.style.filter = 'drop-shadow(0 0 6px #6366f1)';
      } else {
        this.elements.stickLeftCircle.style.filter = '';
        this.elements.stickLeftCircle.setAttribute('fill', 'url(#stick-cap)');
        this.elements.stickLeftCircle.setAttribute('stroke', '#3e4f6d');
        this.elements.stickLeftCircle.setAttribute('stroke-width', '1.8');
      }
    }

    // Right Stick (Axes 2, 3) & R3 (11)
    const rawRx = rightStickOverride ? rightStickOverride.x : (a[2] || 0);
    const rawRy = rightStickOverride ? rightStickOverride.y : (a[3] || 0);
    const rx = rawRx * 15;
    const ry = rawRy * 15;
    if (this.elements.stickRightCap) {
      this.elements.stickRightCap.setAttribute('transform', `translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`);
      if (b[11]?.pressed) {
        this.elements.stickRightCircle.setAttribute('fill', 'url(#stick-cap)');
        this.elements.stickRightCircle.setAttribute('stroke', '#6366f1');
        this.elements.stickRightCircle.setAttribute('stroke-width', '2.5');
        this.elements.stickRightCircle.style.filter = 'drop-shadow(0 0 6px #6366f1)';
      } else {
        this.elements.stickRightCircle.style.filter = '';
        this.elements.stickRightCircle.setAttribute('fill', 'url(#stick-cap)');
        this.elements.stickRightCircle.setAttribute('stroke', '#3e4f6d');
        this.elements.stickRightCircle.setAttribute('stroke-width', '1.8');
      }
    }
  }

  triggerVibrationVisual(active) {
    if (this.elements.body) {
      if (active) {
        this.elements.body.classList.add('vibrating');
      } else {
        this.elements.body.classList.remove('vibrating');
      }
    }
  }
}

window.ControllerVisualizer = ControllerVisualizer;
