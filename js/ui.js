// Gamble — header, menu, theme, language, modals, toast, settings.
import { t, lang, setLang, applyI18n, onLangChange } from './i18n.js';

export const $ = (id) => document.getElementById(id);
const root = document.documentElement;

// ---------- Settings (kept in localStorage) ----------
const SETTINGS_KEY = 'gamble-settings';
const DEFAULTS = {
  speed: 'normal', instant: false, cameraAnim: true,
  diceCount: 1, pipMode: 6, pinned: false,
  tapMode: 'reroll', // games: tapped dice are rolled again ('reroll') or kept ('keep')
};
export const settings = { ...DEFAULTS };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { /* ignore */ }
const settingListeners = [];
export function onSettingChange(fn) { settingListeners.push(fn); }
export function setSetting(key, value) {
  settings[key] = value;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ }
  settingListeners.forEach((fn) => fn(key, value));
}

// ---------- Theme ----------
function applyTheme(th) {
  root.dataset.theme = th;
  $('themeLabel').textContent = th === 'dark' ? t('menu.light') : t('menu.dark');
  document.querySelector('meta[name="theme-color"]').content = th === 'dark' ? '#131313' : '#f4f4f2';
}
let theme = 'dark';
try { theme = localStorage.getItem('gamble-theme') || 'dark'; } catch (e) { /* private mode */ }

// ---------- Menu ----------
const menu = $('menu');
export function closeMenu() { menu.hidden = true; }

// ---------- Modals ----------
export function openModal(id) { closeMenu(); $(id).hidden = false; }
export function closeModal(el) { (typeof el === 'string' ? $(el) : el).hidden = true; }
function openModals() { return [...document.querySelectorAll('.modal-bg')].filter((m) => !m.hidden); }
export function anyModalOpen() { return openModals().length > 0; }

// ---------- Toast ----------
let toastTimer = 0;
export function toast(msg, ms = 3600) {
  const el = $('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// Segment control helper: buttons with data-value, one active.
export function bindSegment(el, value, onPick) {
  const show = (v) => el.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.value === String(v)));
  show(value);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b || b.disabled) return;
    show(b.dataset.value);
    onPick(b.dataset.value);
  });
  return show;
}

// Typing in a field must not trigger keyboard shortcuts.
export function isTyping(e) {
  const el = e.target;
  return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export function initUI(version) {
  applyI18n();
  root.lang = lang;
  applyTheme(theme);

  $('menuBtn').onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
  $('themeItem').onclick = () => {
    theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('gamble-theme', theme); } catch (e) { /* private mode */ }
    applyTheme(theme);
    closeMenu();
  };
  $('helpItem').onclick = () => openModal('helpModal');
  $('aboutItem').onclick = () => { $('aboutVersion').textContent = version; openModal('aboutModal'); };
  $('settingsItem').onclick = () => openModal('settingsModal');

  document.querySelectorAll('.modal-bg').forEach((bg) => {
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) closeModal(bg); });
  });

  // Language: DE/EN in the header, the shortcut T switches.
  const toggleLang = () => setLang(lang === 'en' ? 'de' : 'en');
  $('langBtn').onclick = toggleLang;
  onLangChange(() => applyTheme(root.dataset.theme));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const m = openModals();
      if (m.length) closeModal(m[m.length - 1]); else closeMenu();
      return;
    }
    if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e)) toggleLang();
  });

  $('fullscreenBtn').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else root.requestFullscreen?.().catch(() => toast(t('fullscreen.na')));
  };

  // Settings modal: rolling and games.
  bindSegment($('speedToggle'), settings.speed, (v) => setSetting('speed', v));
  $('instantThrowToggle').checked = settings.instant;
  $('instantThrowToggle').onchange = (e) => setSetting('instant', e.target.checked);
  $('cameraAnimToggle').checked = settings.cameraAnim;
  $('cameraAnimToggle').onchange = (e) => setSetting('cameraAnim', e.target.checked);
  bindSegment($('tapModeToggle'), settings.tapMode, (v) => setSetting('tapMode', v));

  // Offline support and updates.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) $('updateBar').hidden = false; });
    $('updateReload').onclick = () => location.reload();
    $('updateLater').onclick = () => { $('updateBar').hidden = true; };
  }
}
