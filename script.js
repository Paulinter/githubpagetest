const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const shareButton = document.getElementById('share-button');
const shareStatus = document.getElementById('share-status');

const shareDialog = document.getElementById('share-dialog');
const shareUrl = document.getElementById('share-url');
let shareInProgress = false;
let labelTimer;
shareDialog.addEventListener('close', () => shareButton.focus());

shareButton?.addEventListener('click', async () => {
  if (shareInProgress || shareDialog.open) return;
  shareInProgress = true;
  const data = { title: 'Paulinter', text: 'Encuentra a Paulinter en sus redes.', url: location.protocol === 'https:' ? location.origin + location.pathname : 'https://pagina-web-paulinter.onrender.com/' };
  try {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      shareStatus.textContent = 'Enlace copiado al portapapeles.';
      const label = shareButton.querySelector('span');
      label.textContent = 'Copiado';
      clearTimeout(labelTimer);
      labelTimer = window.setTimeout(() => { label.textContent = 'Compartir'; }, 2200);
    } catch {
      shareUrl.value = data.url;
      shareDialog.showModal();
      shareUrl.focus();
      shareUrl.select();
    }
  } finally {
    shareInProgress = false;
  }
});

// Mark the current destination without changing native hash navigation.
const sectionLinks = [...document.querySelectorAll('.mast nav a[href^="#"]')];
function markCurrentSection() {
  for (const link of sectionLinks) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', markCurrentSection);
markCurrentSection();

// Load the privacy-enhanced player only when the visitor selects a video.
const player = document.getElementById('player');
const screenArea = document.getElementById('screen');
const watchLink = document.getElementById('watch-link');
const videoLinks = [...document.querySelectorAll('.video')];
let currentVideo = 0;
function playVideo(index) {
  currentVideo = index;
  const link = videoLinks[index];
  const title = link.querySelector('h3').textContent;
  const id = new URL(link.href).searchParams.get('v');
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1';
  document.getElementById('playing').textContent = title;
  watchLink.href = link.href;
  screenArea.replaceChildren(frame);
  if (!player.open) player.showModal();
}
if (typeof player.showModal === 'function' && /^https?:$/.test(location.protocol)) {
  videoLinks.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.querySelector('.play-label').textContent = 'Reproducir';
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      playVideo(index);
    });
  });
}
document.getElementById('next-video').addEventListener('click', () => {
  playVideo((currentVideo + 1) % videoLinks.length);
});
document.getElementById('close-video').addEventListener('click', () => player.close());
player.addEventListener('close', () => {
  if (!player.open) screenArea.replaceChildren();
});
