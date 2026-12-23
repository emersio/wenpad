// The website's landing page: the slide-in bar, the screenshots of the app, and the install cards: the visitor's
// platform picks the leading card, and Copy command copies a card's command.
import shots from './landing-shots.js';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Screenshots of the real app. Each comes in light and dark; only the one in view loads, and phones get their own
 * size where the shot has one.
 */
const picture = (name, theme) => {
  const { desktop: [width, height], phone } = shots[name];
  const source = phone
    ? `<source media="(max-width: 760px)" srcset="/landing/${name}-${theme}-phone.webp" width="${phone[0]}" `
      + `height="${phone[1]}">`
    : '';
  return `<picture class="shot-${theme}">${source}<img src="/landing/${name}-${theme}-desktop.webp" width="${width}" `
    + `height="${height}" alt="" loading="lazy" decoding="async"></picture>`;
};

// Each demo names its shots; in a pair the second sits over the first, lower right.
for (const demo of document.querySelectorAll('.demo[data-shots]')) {
  const names = demo.dataset.shots.split(' ');
  const place = i => (names.length < 2 ? '' : i ? ' shot-front' : ' shot-back');
  demo.innerHTML = names.map((name, i) =>
    `<div class="shot${place(i)}" data-shot="${name}">${picture(name, 'light')}${picture(name, 'dark')}</div>`).join('');
}
// A screenshot that fails to load leaves its section showing its text alone.
for (const image of document.querySelectorAll('.demo img'))
  image.addEventListener('error', () => image.closest('.demo').classList.add('unavailable'));

// The bar slides in once no part of the doorway is on screen.
const bar = document.querySelector('.site-bar');
new IntersectionObserver(([entry]) => bar.classList.toggle('shown', !entry.isIntersecting))
  .observe(document.querySelector('.doorway'));

for (const link of document.querySelectorAll('a.brand'))
  link.addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });

function lead({ userAgent, platform }) {
  if (platform ? platform === 'Windows' : /Windows/.test(userAgent)) return 'windows';
  if (platform ? platform === 'macOS' : /Macintosh/.test(userAgent)) return 'macos';
  // Android and ChromeOS also report Linux, and the Flatpak is built for x86_64 only.
  if ((platform && platform !== 'Linux') || /Android|CrOS|iPhone|iPad|iPod|aarch64|arm/i.test(userAgent))
    return undefined;
  return /Linux/.test(userAgent) ? 'linux' : undefined;
}

const visitor = { userAgent: navigator.userAgent, platform: navigator.userAgentData?.platform };
const cards = document.querySelector('.install-cards');

// The leading card comes first and holds the section's one primary button. With no platform to go on, the page's
// own order stands: Windows, Linux, then macOS.
const leading = lead(visitor);
if (leading) {
  const card = cards.querySelector(`[data-card="${leading}"]`);
  cards.prepend(card);
  cards.querySelector('.primary').classList.remove('primary');
  card.querySelector('[data-main]').classList.add('primary');
}

for (const terminal of document.querySelectorAll('.install-terminal')) {
  const status = terminal.querySelector('.install-status');
  terminal.querySelector('.install-copy').addEventListener('click', () => {
    navigator.clipboard.writeText(terminal.querySelector('.install-command code').textContent).then(
      () => { status.textContent = 'Command copied.'; },
      () => { status.textContent = 'Clipboard access was declined. Select the command and copy it using your device shortcut.'; });
  });
}
