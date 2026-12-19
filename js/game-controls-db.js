// Game Controls Engine (Dynamic JSON Architecture)

// Loads games cleanly from game-controls-db.json with 1-click cloud sync support

let GAME_CONTROLS_DB = [];



class GameDatabase {

  static DEFAULT_REMOTE_URL = 'https://raw.githubusercontent.com/zexexwashere/gamepad-database/main/game-controls-db.json';

  static STORAGE_KEY = 'gamepad_tools_synced_db';

  static URL_KEY = 'gamepad_tools_db_source_url';



  constructor() {

    this.games = [];

    this.isLoaded = false;

    this.loadPromise = this.initDatabase();

  }



  async initDatabase() {

    // 1. Load local game-controls-db.json file first (sole database source on disk)

    try {

      const res = await fetch('game-controls-db.json?v=' + Date.now());

      if (res.ok) {

        const data = await res.json();

        const list = Array.isArray(data) ? data : (data.games || []);

        if (Array.isArray(list) && list.length > 0) {

          this.setGames(list);

          return;

        }

      }

    } catch (e) {

      console.info('Could not fetch local game-controls-db.json, checking cache...', e);

    }



    // 2. Check localStorage cache

    try {

      const cached = localStorage.getItem(GameDatabase.STORAGE_KEY);

      if (cached) {

        const parsed = JSON.parse(cached);

        const list = Array.isArray(parsed) ? parsed : (parsed.games || []);

        if (Array.isArray(list) && list.length > 0) {

          this.setGames(list);

          return;

        }

      }

    } catch (e) {}



    // 3. If neither exists, fetch directly from GitHub

    await this.syncFromRemote();

  }



  setGames(list) {

    this.games = list;

    this.isLoaded = true;

    window.GAME_CONTROLS_DB = this.games;

    if (window.gameControlsGuide && typeof window.gameControlsGuide.updateGameCountUI === 'function') {

      window.gameControlsGuide.updateGameCountUI();

    }

  }



  getRemoteUrl() {

    return localStorage.getItem(GameDatabase.URL_KEY) || GameDatabase.DEFAULT_REMOTE_URL;

  }



  setRemoteUrl(url) {

    if (url && url.trim()) {

      localStorage.setItem(GameDatabase.URL_KEY, url.trim());

    } else {

      localStorage.removeItem(GameDatabase.URL_KEY);

    }

  }



  async syncFromRemote(customUrl = null) {

    const url = customUrl || this.getRemoteUrl();

    try {

      // 1. Ask local C# launcher to write game-controls-db.json to disk

      try {

        fetch('/api/sync-db', { signal: AbortSignal.timeout(3000) }).catch(() => {});

      } catch (e) {}



      // 2. Fetch directly from GitHub raw URL in browser

      const res = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });

      if (!res.ok) throw new Error('HTTP ' + res.status);

      const data = await res.json();

      const list = Array.isArray(data) ? data : (data.games || []);

      if (!Array.isArray(list) || list.length === 0) {

        throw new Error('Invalid format: expected array of games');

      }



      this.setGames(list);

      localStorage.setItem(GameDatabase.STORAGE_KEY, JSON.stringify(list));



      return {

        success: true,

        count: this.games.length,

        newCount: list.length,

        version: data.version || 'latest',

        lastUpdated: data.last_updated || new Date().toISOString().split('T')[0]

      };

    } catch (err) {

      return { success: false, error: err.message, count: (this.games ? this.games.length : 0) };

    }

  }



  importDatabaseJson(jsonString) {

    try {

      const data = JSON.parse(jsonString);

      const list = Array.isArray(data) ? data : (data.games || []);

      if (!Array.isArray(list) || list.length === 0) {

        throw new Error('JSON does not contain a valid games list');

      }

      this.setGames(list);

      localStorage.setItem(GameDatabase.STORAGE_KEY, JSON.stringify(this.games));

      return { success: true, count: this.games.length };

    } catch (e) {

      return { success: false, error: e.message };

    }

  }



  exportDatabaseJson() {

    return JSON.stringify({

      version: '1.0.0',

      last_updated: new Date().toISOString().split('T')[0],

      total_games: this.games.length,

      games: this.games

    }, null, 2);

  }



  search(query) {



    if (!query || !query.trim()) {



      return this.games;



    }







    const q = query.trim().toLowerCase();



    const qNorm = q.replace(/[^a-z0-9]/g, '');



    const escapeRegex = s => s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');



    const wordBoundaryRegex = new RegExp('(?:^|[^a-z0-9])' + escapeRegex(q), 'i');







    // Popular gaming abbreviations expansion



    const abbrevs = {



      gta: 'grand theft auto',



      cod: 'call of duty',



      re: 'resident evil',



      ac: "assassin's creed",



      gow: 'god of war',



      p5: 'persona 5',



      p4: 'persona 4',



      p3: 'persona 3',



      ff: 'final fantasy',



      mgs: 'metal gear solid',



      kcd: 'kingdom come',



      tlou: 'the last of us',



      nfs: 'need for speed',



      fc: 'far cry',



      ddlc: 'doki doki literature club',



      kotor: 'knights of the old republic',



      sw: 'star wars',



      l4d: 'left 4 dead',



      hl: 'half-life',



      tf2: 'team fortress 2',



      cs: 'counter-strike',



      cs2: 'counter-strike 2',



      twd: 'the walking dead',



      civ: 'civilization',



      dw: 'dynasty warriors',



      'metha cameloon': 'metaphor refantazio',



      cameloon: 'metaphor refantazio',



      metha: 'metaphor refantazio',



      nightreign: 'elden ring nightreign',



      '5 hearts': 'five hearts',



      'subahibi': 'wonderful everyday',



      'subarashiki': 'wonderful everyday',



      'gta 5': 'grand theft auto v',



      'gta 6': 'grand theft auto vi',



      'gta 4': 'grand theft auto iv',



      'gta v': 'grand theft auto v',



      'gta vi': 'grand theft auto vi',



      'gta iv': 'grand theft auto iv',



      'gta sa': 'grand theft auto: san andreas',



      'gta vc': 'grand theft auto: vice city'



    };







    let expandedTerms = [q];



    for (const [abbr, full] of Object.entries(abbrevs)) {



      if (q === abbr || q.startsWith(abbr + ' ') || q.startsWith(abbr + '2') || q.startsWith(abbr + '3') || q.startsWith(abbr + '4') || q.startsWith(abbr + '5') || q.startsWith(abbr + '6')) {



        expandedTerms.push(q.replace(abbr, full));



      }



    }







    // TIER 1: Check strictly against TITLE (game.name)



    const titleMatches = [];



    for (const game of this.games) {



      const nameLower = (game.name || '').toLowerCase();



      const nameNorm = nameLower.replace(/[^a-z0-9]/g, '');



      let titleScore = -1;







      // Check all expanded terms



      for (const term of expandedTerms) {



        const termNorm = term.replace(/[^a-z0-9]/g, '');



        const termRegex = new RegExp('(?:^|[^a-z0-9])' + escapeRegex(term), 'i');







        if (nameLower.startsWith(term) || (termNorm.length >= 3 && nameNorm.startsWith(termNorm))) {



          titleScore = Math.max(titleScore, 100);



        } else if (termRegex.test(nameLower)) {



          titleScore = Math.max(titleScore, 85);



        } else if (termNorm.length >= 3 && nameNorm.includes(termNorm)) {



          titleScore = Math.max(titleScore, 70);



        } else if (term.length >= 3 && nameLower.includes(term)) {



          titleScore = Math.max(titleScore, 60);



        }



      }







      if (titleScore > 0) {



        titleMatches.push({ game, score: titleScore });



      }



    }







    // IF ANY TITLE MATCHES EXIST, RETURN ONLY TITLE MATCHES!



    // This guarantees typing "person" returns ONLY Persona games,



    // and never pollutes results with FPS/survival games matching "First-Person".



    if (titleMatches.length > 0) {



      titleMatches.sort((a, b) => b.score - a.score || a.game.name.length - b.game.name.length);



      const seen = new Set();



      const uniqueResults = [];



      for (const m of titleMatches) {



        const key = m.game.name.toLowerCase().trim();



        if (!seen.has(key)) {



          seen.add(key);



          uniqueResults.push(m.game);



        }



      }



      return uniqueResults;



    }







    // TIER 2: Check strictly against GAME STUDIO (developer) and PUBLISHER



    const studioMatches = [];



    for (const game of this.games) {



      const devLower = (game.developer || game.studio || '').toLowerCase();



      const pubLower = (game.publisher || '').toLowerCase();



      let studioScore = -1;







      if (devLower.startsWith(q) || pubLower.startsWith(q)) {



        studioScore = 70;



      } else if (wordBoundaryRegex.test(devLower) || wordBoundaryRegex.test(pubLower)) {



        studioScore = 50;



      } else if (q.length >= 3 && (devLower.includes(q) || pubLower.includes(q))) {



        studioScore = 30;



      }







      if (studioScore > 0) {



        studioMatches.push({ game, score: studioScore });



      }



    }







    if (studioMatches.length > 0) {



      studioMatches.sort((a, b) => b.score - a.score || a.game.name.length - b.game.name.length);



      const seen = new Set();



      const uniqueResults = [];



      for (const m of studioMatches) {



        const key = m.game.name.toLowerCase().trim();



        if (!seen.has(key)) {



          seen.add(key);



          uniqueResults.push(m.game);



        }



      }



      return uniqueResults;



    }







    // TIER 3: Check strictly against GENRE (game.genre)



    // Only match discrete genre words (e.g. "racing", "fighting", "shooter", "horror", "rpg").



    // Do NOT match partial fragments like "-person" inside "first-person".



    const genreMatches = [];



    const genreWordRegex = new RegExp('(?:^|[^a-z0-9])' + escapeRegex(q) + '(?:$|[^a-z0-9])', 'i');



    const genrePrefixRegex = new RegExp('(?:^|[^a-z0-9])' + escapeRegex(q), 'i');







    for (const game of this.games) {



      const genreLower = (game.genre || '').toLowerCase();



      let genreScore = -1;







      // Disallow generic fragment words



      if (q === 'person' || q === 'first' || q === 'third') {



        continue;



      }







      if (genreWordRegex.test(genreLower)) {



        genreScore = 40;



      } else if (q.length >= 3 && genrePrefixRegex.test(genreLower)) {



        genreScore = 20;



      }







      if (genreScore > 0) {



        genreMatches.push({ game, score: genreScore });



      }



    }







    genreMatches.sort((a, b) => b.score - a.score || a.game.name.length - b.game.name.length);



    const seen = new Set();



    const uniqueResults = [];



    for (const m of genreMatches) {



      const key = m.game.name.toLowerCase().trim();



      if (!seen.has(key)) {



        seen.add(key);



        uniqueResults.push(m.game);



      }



    }



    return uniqueResults;



  }







  getGameById(id) {



    return this.games.find(g => g.id === id) || null;



  }

}

// Global singleton instances
window.gameDatabase = new GameDatabase();
window.gameControlsEngine = window.gameDatabase;
window.GAME_CONTROLS_DB = GAME_CONTROLS_DB;
// Pure JSON database architecture: all games live in game-controls-db.json
