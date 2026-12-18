// Gamble — languages (English default, German). Static text uses data-i18n* attributes,
// long texts (Help, About) are written twice with data-lang="en" / data-lang="de".

const dict = {
  en: {
    'app.tagline': 'Try not to Handle',
    'nav.home': 'Home',
    'nav.back': 'Back',
    'menu.settings': 'Settings',
    'menu.light': 'Light mode',
    'menu.dark': 'Dark mode',
    'menu.help': 'Help',
    'menu.about': 'About',
    'lang.title': 'Language (shortcut: T)',
    'fullscreen': 'Fullscreen',
    'fullscreen.na': 'Fullscreen is not available here.',
    'close': 'Close',
    'update.text': 'Gamble was updated.',
    'update.reload': 'Reload',
    'update.later': 'Later',

    'home.roll': 'Roll dice',
    'home.rollSub': '1 to 20 dice, thrown with real physics',
    'home.stats': 'Statistics',
    'home.statsSub': 'Every throw, filtered by time, dice and game — export as JSON',
    'home.games': 'Games',
    'home.gamesSub': 'Dice games with score sheet, players and probabilities',

    'tray.loading': 'Loading dice model…',
    'tray.pin': 'Pin the tray (stays on top while you scroll)',
    'tray.unpin': 'Unpin the tray',
    'tray.engineFail': 'Could not load the 3D engine from ./vendor/ — check that all 4 files (three.module.js, GLTFLoader.js, BufferGeometryUtils.js, cannon-es.js) are present, then reload.',
    'tray.noMesh': 'Could not find a mesh inside D6.glb.',
    'tray.modelFail': 'Failed to load models/D6.glb — check that the file is committed at exactly that path (case-sensitive) and reload.',
    'tray.flewOff': 'A die flew off the tray and was reset.',
    'tray.stuck': 'A die is stuck — tap the rim of the tray or shake your phone.',
    'tray.stackedOne': 'A die lies on top of another one — its top number was counted.',
    'tray.stackedMany': '{n} dice lie on top of others — their top numbers were counted.',
    'tray.rollAgain': 'Roll again',

    'roll.title': 'Roll dice',
    'roll.throw': 'Throw',
    'roll.abort': 'Abort',
    'roll.abortConfirm': 'Really cancel this throw?',
    'roll.count': 'Number of dice',
    'roll.less': 'One die less',
    'roll.more': 'One die more',
    'roll.result': 'Result',
    'roll.sum': 'Sum',
    'roll.dieType': 'Dice type',
    'roll.dieTypeHint': 'More dice types (D4, D10, D12, D20, D50, D100, coin) are coming later.',
    'roll.pipMode': 'Pip mode',
    'roll.pip3': '1–3 (doubled)',
    'roll.pip6Hint': 'Standard die: each number 1–6 appears once.',
    'roll.pip3Hint': 'Each number 1–3 appears twice (physical roll shown in parentheses).',
    'roll.saved': 'Every throw is saved in this browser and shows up in the statistics.',

    'settings.title': 'Settings',
    'settings.rolling': 'Rolling',
    'settings.speed': 'Roll speed',
    'settings.slow': 'Slow',
    'settings.normal': 'Normal',
    'settings.fast': 'Fast',
    'settings.instant': 'Instant roll (no animation)',
    'settings.camera': 'Camera moves over dice after roll',
    'settings.cameraHint': 'Only when rolling freely; in games the camera stays above the whole tray.',
    'settings.games': 'Games',
    'settings.tapMode': 'Tapped dice are …',
    'settings.tapReroll': 'rolled again',
    'settings.tapKeep': 'kept (safe)',
    'settings.tapHint': 'Tapped dice get a frame. Dice that are not rolled again move to the left edge of the tray.',

    'stats.title': 'Statistics',
    'games.title': 'Games',
  },
  de: {
    'app.tagline': 'Try not to Handle',
    'nav.home': 'Start',
    'nav.back': 'Zurück',
    'menu.settings': 'Einstellungen',
    'menu.light': 'Heller Modus',
    'menu.dark': 'Dunkler Modus',
    'menu.help': 'Hilfe',
    'menu.about': 'Über',
    'lang.title': 'Sprache (Taste: T)',
    'fullscreen': 'Vollbild',
    'fullscreen.na': 'Vollbild ist hier nicht verfügbar.',
    'close': 'Schließen',
    'update.text': 'Gamble wurde aktualisiert.',
    'update.reload': 'Neu laden',
    'update.later': 'Später',

    'home.roll': 'Würfeln',
    'home.rollSub': '1 bis 20 Würfel, mit echter Physik geworfen',
    'home.stats': 'Statistik',
    'home.statsSub': 'Jeder Wurf, gefiltert nach Zeit, Würfeln und Spiel — Export als JSON',
    'home.games': 'Spiele',
    'home.gamesSub': 'Würfelspiele mit Spielblock, Spielern und Wahrscheinlichkeiten',

    'tray.loading': 'Würfelmodell wird geladen …',
    'tray.pin': 'Schale fixieren (bleibt beim Scrollen oben)',
    'tray.unpin': 'Schale lösen',
    'tray.engineFail': 'Die 3D-Engine konnte nicht aus ./vendor/ geladen werden — prüfe, ob alle 4 Dateien (three.module.js, GLTFLoader.js, BufferGeometryUtils.js, cannon-es.js) da sind, und lade neu.',
    'tray.noMesh': 'In D6.glb wurde kein Modell gefunden.',
    'tray.modelFail': 'models/D6.glb konnte nicht geladen werden — prüfe, ob die Datei genau unter diesem Pfad liegt (Groß-/Kleinschreibung), und lade neu.',
    'tray.flewOff': 'Ein Würfel ist aus der Schale geflogen und wurde neu geworfen.',
    'tray.stuck': 'Ein Würfel hängt schief — tippe auf den Rand der Schale oder schüttle das Handy.',
    'tray.stackedOne': 'Ein Würfel liegt auf einem anderen — seine obere Zahl wurde gezählt.',
    'tray.stackedMany': '{n} Würfel liegen auf anderen — ihre oberen Zahlen wurden gezählt.',
    'tray.rollAgain': 'Neu werfen',

    'roll.title': 'Würfeln',
    'roll.throw': 'Werfen',
    'roll.abort': 'Abbrechen',
    'roll.abortConfirm': 'Diesen Wurf wirklich abbrechen?',
    'roll.count': 'Anzahl Würfel',
    'roll.less': 'Ein Würfel weniger',
    'roll.more': 'Ein Würfel mehr',
    'roll.result': 'Ergebnis',
    'roll.sum': 'Summe',
    'roll.dieType': 'Würfeltyp',
    'roll.dieTypeHint': 'Weitere Würfel (D4, D10, D12, D20, D50, D100, Münze) kommen später.',
    'roll.pipMode': 'Augenmodus',
    'roll.pip3': '1–3 (doppelt)',
    'roll.pip6Hint': 'Normaler Würfel: jede Zahl 1–6 kommt einmal vor.',
    'roll.pip3Hint': 'Jede Zahl 1–3 kommt zweimal vor (die geworfene Seite steht in Klammern).',
    'roll.saved': 'Jeder Wurf wird in diesem Browser gespeichert und erscheint in der Statistik.',

    'settings.title': 'Einstellungen',
    'settings.rolling': 'Würfeln',
    'settings.speed': 'Wurfgeschwindigkeit',
    'settings.slow': 'Langsam',
    'settings.normal': 'Normal',
    'settings.fast': 'Schnell',
    'settings.instant': 'Sofortwurf (ohne Animation)',
    'settings.camera': 'Kamera fährt nach dem Wurf über die Würfel',
    'settings.cameraHint': 'Nur beim freien Würfeln; in Spielen bleibt die Kamera über der ganzen Schale.',
    'settings.games': 'Spiele',
    'settings.tapMode': 'Angetippte Würfel werden …',
    'settings.tapReroll': 'neu gewürfelt',
    'settings.tapKeep': 'behalten (sicher)',
    'settings.tapHint': 'Angetippte Würfel bekommen einen Rahmen. Würfel, die nicht neu gewürfelt werden, rücken an den linken Rand der Schale.',

    'stats.title': 'Statistik',
    'games.title': 'Spiele',
  },
};

const LANG_KEY = 'gamble-lang';
export let lang = 'en';
try { const l = localStorage.getItem(LANG_KEY); if (l === 'de' || l === 'en') lang = l; } catch (e) { /* private mode */ }

const listeners = [];
export function onLangChange(fn) { listeners.push(fn); }

// Adds more strings (each module brings its own).
export function addStrings(more) {
  for (const l of Object.keys(more)) Object.assign(dict[l], more[l]);
}

export function t(key, vars) {
  let s = dict[lang][key] ?? dict.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

export function setLang(l) {
  lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* private mode */ }
  document.documentElement.lang = l;
  applyI18n();
  listeners.forEach((fn) => fn(l));
}

// Locale for numbers and dates.
export function locale() { return lang === 'de' ? 'de-DE' : 'en-GB'; }
export function fmtNum(n, digits = 0) {
  return n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function fmtDate(ts, withTime = true) {
  const o = withTime
    ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' };
  return new Date(ts).toLocaleString(locale(), o);
}
