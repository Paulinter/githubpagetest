const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const shareButton = document.getElementById('share-button');
const shareStatus = document.getElementById('share-status');

const shareDialog = document.getElementById('share-dialog');
const shareUrl = document.getElementById('share-url');
shareUrl.addEventListener('focus', () => shareUrl.select());
shareUrl.addEventListener('click', () => shareUrl.select());
const sectionNames = new Map([
  ['#videos', 'Videos del canal'],
  ['#redes', 'Mis redes'],
  ['#sobre-mi', 'Sobre mí'],
]);
const shareUrlLabel = document.querySelector('label[for="share-url"]');
let shareInProgress = false;
let labelTimer;
let shareRevision = 0;
shareDialog.addEventListener('close', () => {
  if (!shareDialog.open && document.activeElement === document.body) shareButton.focus();
});

function shareIsVisible() {
  const rect = shareButton.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const left = viewport?.offsetLeft ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  return rect.bottom > top && rect.top < bottom && rect.right > left && rect.left < right;
}

shareButton?.addEventListener('click', async () => {
  if (shareInProgress || shareDialog.open) return;
  shareInProgress = true;
  const revision = shareRevision;
  const startingFocus = document.activeElement;
  const startingVisible = shareIsVisible();
  shareStatus.textContent = '';
  clearTimeout(labelTimer);
  setShareLabel();
  const section = sectionNames.get(location.hash);
  // Keep shared links valid after a temporary preview expires.
  const baseUrl = 'https://pagina-web-paulinter.onrender.com/';
  const data = {
    title: section ? section + ' · Paulinter' : 'Paulinter',
    text: section ? undefined : 'Encuentra a Paulinter en sus redes.',
    url: baseUrl + (section ? location.hash : ''),
  };
  try {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error?.name === 'AbortError' || revision !== shareRevision) return;
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      if (revision !== shareRevision) return;
      shareStatus.textContent = section ? 'Enlace a «' + section + '» copiado.' : 'Enlace copiado al portapapeles.';
      setShareLabel('Copiado');
      labelTimer = window.setTimeout(() => setShareLabel(), 2200);
    } catch {
      if (revision !== shareRevision) return;
      // A delayed permission error must not open a modal over another section.
      if ((startingVisible && !shareIsVisible()) || (document.activeElement !== startingFocus && document.activeElement !== shareButton)) {
        shareStatus.textContent = 'No se pudo copiar el enlace. Vuelve a usar Compartir para verlo.';
        setShareLabel('Reintentar');
        return;
      }
      shareUrlLabel.textContent = section ? 'Enlace a «' + section + '»' : 'Enlace de la página';
      shareUrl.value = data.url;
      shareDialog.showModal();
      shareUrl.focus();
      shareUrl.select();
    }
  } finally {
    shareInProgress = false;
  }
});

if (typeof shareDialog.showModal === 'function') shareButton.hidden = false;

// Mark the current destination without changing native hash navigation.
const sectionLinks = [...document.querySelectorAll('.mast nav a[href^="#"]')];
function setShareLabel(text = 'Compartir') {
  const section = sectionNames.get(location.hash);
  const action = section ? 'Compartir sección: ' + section : 'Compartir este perfil';
  const label = text === 'Compartir' ? action : text + '. ' + action;
  shareButton.querySelector('span').textContent = text;
  shareButton.setAttribute('aria-label', label);
  shareButton.title = label;
}
function markCurrentSection() {
  setShareLabel();
  for (const link of sectionLinks) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', () => {
  shareRevision++;
  clearTimeout(labelTimer);
  shareStatus.textContent = '';
  if (shareDialog.open) {
    shareDialog.close();
    const destination = location.hash || '#inicio';
    if (destination === '#inicio' || sectionNames.has(destination)) {
      document.getElementById(destination.slice(1))?.focus({ preventScroll: true });
    }
  }
  markCurrentSection();
});
markCurrentSection();

// Load the privacy-enhanced player only when the visitor selects a video.
const player = document.getElementById('player');
const screenArea = document.getElementById('screen');
const watchLink = document.getElementById('watch-link');
const nextVideo = document.getElementById('next-video');
const videoPosition = document.getElementById('video-position');
const localPreview = location.protocol === 'file:';
const videoLinks = [...document.querySelectorAll('.video')];
const videoDescriptions = videoLinks.map(link => link.getAttribute('aria-describedby') ?? '');
function markLastOpened(index) {
  videoLinks.forEach((link, i) => {
    const badge = link.querySelector('.video-last-opened');
    badge.hidden = i !== index;
    link.setAttribute('aria-describedby', videoDescriptions[i] + (i === index ? ' ' + badge.id : ''));
  });
}
let currentVideo = 0;
let openedFromVideo = 0;
let playerSection = '';
let playerHintTimer;
function playVideo(index) {
  clearTimeout(playerHintTimer);
  currentVideo = index;
  const link = videoLinks[index];
  const title = link.querySelector('h3').textContent;
  const id = new URL(link.href).searchParams.get('v');
  document.getElementById('playing').textContent = title;
  videoPosition.textContent = 'Video ' + (index + 1) + ' de ' + videoLinks.length;
  const duration = link.querySelector('time');
  const playingDuration = document.getElementById('playing-duration');
  playingDuration.hidden = !duration;
  playingDuration.textContent = duration?.textContent ?? '';
  if (duration) playingDuration.dateTime = duration.dateTime;
  document.getElementById('playing-duration-text').textContent =
    link.querySelector('.video-meta .sr-only')?.textContent ?? '';
  nextVideo.hidden = videoLinks.length < 2;
  const nextAction = index === videoLinks.length - 1 ? 'Volver al primero' : 'Siguiente video';
  const nextTitle = videoLinks[(index + 1) % videoLinks.length].querySelector('h3').textContent;
  document.getElementById('next-video-action').textContent = nextAction + (index === videoLinks.length - 1 ? ' ↻' : ' →');
  document.getElementById('next-video-title').textContent = nextTitle;
  nextVideo.setAttribute('aria-label', nextAction + ': ' + nextTitle);
  watchLink.href = link.href;
  if (localPreview) {
    const preview = document.createElement('img');
    preview.className = 'player-preview-image';
    preview.src = link.querySelector('img').src;
    preview.alt = '';
    const note = document.createElement('p');
    note.className = 'player-preview-note';
    note.textContent = 'Copia local. Para reproducirlo, abre el video en YouTube.';
    screenArea.replaceChildren(preview, note);
  } else {
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.setAttribute('inert', '');
    frame.tabIndex = -1;
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1';
    const loading = document.createElement('p');
    loading.className = 'player-loading';
    loading.setAttribute('role', 'status');
    loading.textContent = 'Cargando el reproductor de YouTube…';
    playerHintTimer = setTimeout(() => {
      if (player.open && loading.isConnected) {
        loading.textContent = 'Si no carga, prueba «Abrir en YouTube».';
      }
    }, 8000);
    frame.addEventListener('load', () => {
      if (!loading.isConnected) return;
      clearTimeout(playerHintTimer);
      frame.removeAttribute('inert');
      frame.removeAttribute('tabindex');
      loading.remove();
    }, { once: true });
    screenArea.replaceChildren(frame, loading);
  }
  if (!player.open) {
    openedFromVideo = index;
    playerSection = location.hash;
    player.showModal();
  }
  markLastOpened(index);
}
if (typeof player.showModal === 'function' && (localPreview || /^https?:$/.test(location.protocol))) {
  videoLinks.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.querySelector('.play-label').textContent = localPreview ? 'Vista previa' : 'Reproducir';
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      playVideo(index);
    });
  });
}
nextVideo.addEventListener('click', () => {
  playVideo((currentVideo + 1) % videoLinks.length);
});
document.getElementById('close-video').addEventListener('click', () => player.close());
player.addEventListener('close', () => {
  if (player.open) return;
  clearTimeout(playerHintTimer);
  screenArea.replaceChildren();
  const focused = document.activeElement;
  if (currentVideo !== openedFromVideo &&
      (focused === videoLinks[openedFromVideo] || focused === document.body || player.contains(focused))) {
    videoLinks[currentVideo].focus({ preventScroll: true });
    videoLinks[currentVideo].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
});

// Back/Forward can move to another section while the modal is open.
// Close the player and stop the iframe instead of blocking the destination.
window.addEventListener('hashchange', () => {
  if (!player.open || playerSection === location.hash) return;
  player.close();
  clearTimeout(playerHintTimer);
  screenArea.replaceChildren();
  const target = document.getElementById(location.hash.slice(1) || 'inicio');
  target?.focus({ preventScroll: true });
});
