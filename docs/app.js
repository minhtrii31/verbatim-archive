const themeButton = document.querySelector('.theme');
function applyTheme() {
  const dark = themePreference ? themePreference === 'dark' : systemTheme.matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#161615' : '#f8f8f5';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
}
applyTheme();
themeButton.hidden = false;
systemTheme.addEventListener('change', applyTheme);
themeButton.addEventListener('click', () => {
  themePreference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('verbatim-archive-theme', themePreference); } catch {}
  applyTheme();
});

const menu = document.querySelector('#menu');
const toggle = document.querySelector('.hamburger');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}

toggle.hidden = false;
toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  if (open) menu.querySelector('a').focus();
});
document.addEventListener('click', (event) => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('header')) setMenu(false);
});

const gallery = document.querySelector('.gallery');
const slides = gallery.querySelectorAll('.object');
const stage = gallery.querySelector('.stage');
const pagination = gallery.querySelector('.pagination');
let current = 0;
function moveSlide(step) {
  current = (current + slides.length + step) % slides.length;
  slides.forEach((slide, index) => {
    slide.classList.toggle('current', index === current);
    slide.setAttribute('aria-hidden', String(index !== current));
  });
  gallery.querySelector('#figure').textContent = `Fig. ${String(current + 1).padStart(2, '0')}`;
  gallery.querySelector('#caption').textContent = slides[current].dataset.caption;
}

pagination.hidden = false;
pagination.firstElementChild.addEventListener('click', () => moveSlide(-1));
pagination.lastElementChild.addEventListener('click', () => moveSlide(1));
gallery.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') moveSlide(-1);
  if (event.key === 'ArrowRight') moveSlide(1);
});
let startX;
stage.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary) return;
  stage.setPointerCapture(event.pointerId);
  startX = event.clientX;
});
stage.addEventListener('pointerup', (event) => {
  if (!event.isPrimary || startX === undefined) return;
  const dx = event.clientX - startX;
  if (Math.abs(dx) > 45) moveSlide(dx < 0 ? 1 : -1);
  startX = undefined;
});
stage.addEventListener('pointercancel', () => { startX = undefined; });

const switcher = document.querySelector('.switcher');
const modes = switcher.querySelectorAll('button');
function showMode(selected) {
  modes.forEach(button => {
    const active = button === selected;
    button.setAttribute('aria-pressed', String(active));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
  });
}
switcher.hidden = false;
showMode(modes[0]);
modes.forEach(button => button.addEventListener('click', () => showMode(button)));

const copyStatus = document.querySelector('#copy-status');
document.querySelectorAll('.copy').forEach(button => {
  const code = button.previousElementSibling;
  const icon = button.querySelector('use');
  let timeout;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.dataset.feedback = 'Copied';
      icon.setAttribute('href', '#check');
    } catch {
      window.getSelection().selectAllChildren(code);
      button.dataset.feedback = 'Text selected. Copy manually.';
    }
    copyStatus.textContent = button.dataset.feedback;
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      delete button.dataset.feedback;
      icon.setAttribute('href', '#copy');
      copyStatus.textContent = '';
    }, 2200);
  });
});
