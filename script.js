const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
const printProfile = document.getElementById('print-profile');
if (typeof window.print === 'function') {
  printProfile.closest('.profile-print').hidden = false;
  printProfile.addEventListener('click', () => window.print());
}

const shareButton = document.getElementById('share-button');
const shareStatus = document.getElementById('share-status');

const shareDialog = document.getElementById('share-dialog');
const shareUrl = document.getElementById('share-url');
const openPublicShare = document.getElementById('share-open-public');
const shareRetry = document.getElementById('share-retry');
const shareRetryStatus = document.getElementById('share-retry-status');
let retryRequest = 0;
function resetShareRetry() {
  retryRequest++;
  shareRetry.removeAttribute('aria-disabled');
  shareRetry.removeAttribute('aria-busy');
  shareRetryStatus.textContent = '';
  shareRetry.hidden = typeof navigator.clipboard?.writeText !== 'function';
}
shareRetry.addEventListener('click', async () => {
  if (!shareDialog.open || shareRetry.getAttribute('aria-disabled') === 'true') return;
  const request = ++retryRequest;
  const url = shareUrl.value;
  shareRetry.setAttribute('aria-disabled', 'true');
  shareRetry.setAttribute('aria-busy', 'true');
  shareRetryStatus.textContent = 'Copiando enlace…';
  try {
    await navigator.clipboard.writeText(url);
    if (request !== retryRequest || !shareDialog.open) return;
    shareRetryStatus.textContent = 'Enlace copiado al portapapeles.';
  } catch {
    if (request !== retryRequest || !shareDialog.open) return;
    shareRetryStatus.textContent = 'No se pudo copiar. Selecciona el campo y elige Copiar.';
  } finally {
    if (request === retryRequest && shareDialog.open) {
      shareRetry.removeAttribute('aria-disabled');
      shareRetry.removeAttribute('aria-busy');
    }
  }
});
shareUrl.addEventListener('focus', () => shareUrl.select());
shareUrl.addEventListener('click', () => shareUrl.select());
const sectionNames = new Map([
  ['#videos', 'Videos del canal'],
  ['#redes', 'Mis redes'],
  ['#sobre-mi', 'Sobre mí'],
]);
const videoNames = new Map([...document.querySelectorAll('.video[id]')].map(link =>
  ['#' + link.id, link.querySelector('h3').textContent]));
for (const [hash, title] of videoNames) sectionNames.set(hash, title);
const shareUrlLabel = document.querySelector('label[for="share-url"]');
const shareHelp = document.getElementById('share-help');
const defaultShareHelp = shareHelp.textContent;
const previewVideoShareHelp = 'El enlace lleva a la tarjeta del video en la página publicada, sin iniciar la reproducción. ' +
  'Toca el campo para seleccionar todo y elige Copiar. Con teclado, usa Ctrl+C (Cmd+C en Mac).';
let manualShareTrigger = shareButton;
function showManualShare(label, url, trigger, help = defaultShareHelp) {
  manualShareTrigger = trigger;
  shareUrlLabel.textContent = label;
  shareUrl.value = url;
  resetShareRetry();
  openPublicShare.hidden = location.protocol !== 'file:';
  if (!openPublicShare.hidden) openPublicShare.href = url;
  else openPublicShare.removeAttribute('href');
  shareHelp.textContent = help;
  shareDialog.showModal();
  shareUrl.focus();
  shareUrl.select();
}
let shareInProgress = false;
let labelTimer;
let shareRevision = 0;
shareDialog.addEventListener('close', () => {
  if (!shareDialog.open && document.activeElement === document.body &&
      manualShareTrigger?.isConnected && !manualShareTrigger.closest('dialog:not([open])')) manualShareTrigger.focus();
});

function shareIsVisible(button = shareButton) {
  const rect = button.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop ?? 0;
  const bottom = top + (viewport?.height ?? window.innerHeight);
  const left = viewport?.offsetLeft ?? 0;
  const right = left + (viewport?.width ?? window.innerWidth);
  const dialog = button.closest('dialog[open]');
  const clip = dialog?.getBoundingClientRect();
  // A scrolling dialog can clip its own controls even within the viewport.
  return rect.bottom > Math.max(top, clip?.top ?? top) &&
    rect.top < Math.min(bottom, clip?.bottom ?? bottom) &&
    rect.right > Math.max(left, clip?.left ?? left) &&
    rect.left < Math.min(right, clip?.right ?? right);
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
    if (location.protocol === 'file:' && videoNames.has(location.hash)) {
      showManualShare('Enlace a «' + section + '»', data.url, shareButton, previewVideoShareHelp);
      return;
    }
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
      showManualShare(section ? 'Enlace a «' + section + '»' : 'Enlace de la página', data.url, shareButton);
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
  const visible = videoNames.has(location.hash) ? 'Compartir video'
    : ({ '#videos': 'Compartir videos', '#redes': 'Compartir redes', '#sobre-mi': 'Compartir Sobre mí' }[location.hash] || 'Compartir perfil');
  const action = videoNames.has(location.hash) ? visible + ': ' + section : visible;
  const label = text === 'Compartir' ? action : text + '. ' + action;
  shareButton.dataset.shareLabel = visible;
  shareButton.querySelector('span').textContent = text === 'Compartir' ? visible : text;
  shareButton.setAttribute('aria-label', label);
  shareButton.title = label;
}
function markCurrentSection() {
  setShareLabel();
  for (const link of sectionLinks) {
    if (link.hash === (videoNames.has(location.hash) ? '#videos' : location.hash)) link.setAttribute('aria-current', 'location');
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
const videoCopy = document.getElementById('share-video');
const videoCopyStatus = document.getElementById('video-share-status');
let videoCopyRevision = 0;
let videoCopyTimer;
let currentVideoTitle = '';
function setVideoCopyLabel(text = 'Copiar enlace') {
  videoCopy.querySelector('span').textContent = text;
  videoCopy.setAttribute('aria-label', (text === 'Copiar enlace' ? '' : text + '. ') +
    'Copiar enlace al video: ' + currentVideoTitle);
}
function resetVideoCopy(title = currentVideoTitle) {
  videoCopyRevision++;
  clearTimeout(videoCopyTimer);
  currentVideoTitle = title;
  videoCopyStatus.textContent = '';
  setVideoCopyLabel();
}
videoCopy.addEventListener('click', async () => {
  if (!player.open || shareDialog.open) return;
  const revision = ++videoCopyRevision;
  const startingFocus = document.activeElement;
  const startingVisible = shareIsVisible(videoCopy);
  const url = 'https://pagina-web-paulinter.onrender.com/#' + videoLinks[currentVideo].id;
  const label = 'Enlace a «' + currentVideoTitle + '»';
  clearTimeout(videoCopyTimer);
  videoCopyStatus.textContent = '';
  setVideoCopyLabel();
  if (localPreview) {
    showManualShare(label, url, videoCopy, previewVideoShareHelp);
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    if (revision !== videoCopyRevision || !player.open) return;
    videoCopyStatus.textContent = 'Enlace al video copiado.';
    setVideoCopyLabel('Copiado');
    videoCopyTimer = setTimeout(() => setVideoCopyLabel(), 2200);
  } catch {
    if (revision !== videoCopyRevision || !player.open) return;
    // Do not interrupt the video again if the visitor has scrolled away.
    if ((startingVisible && !shareIsVisible(videoCopy)) ||
        (document.activeElement !== videoCopy && document.activeElement !== startingFocus)) {
      videoCopyStatus.textContent = 'No se pudo copiar. Vuelve a usar Copiar enlace para verlo.';
      setVideoCopyLabel('Reintentar');
      return;
    }
    showManualShare(label, url, videoCopy);
  }
});
// Share a specific video from its card without starting playback or contacting YouTube.
let cardShareRevision = 0;
const cardShares = [...document.querySelectorAll('.card-share')];
function setCardShareLabel(button, text = 'Copiar enlace') {
  const title = videoNames.get('#' + button.dataset.video);
  button.querySelector('span').textContent = text;
  button.setAttribute('aria-label', (text === 'Copiar enlace' ? '' : text + '. ') + 'Copiar enlace al video: ' + title);
}
if (typeof shareDialog.showModal === 'function') cardShares.forEach(button => {
  const status = button.nextElementSibling;
  const title = videoNames.get('#' + button.dataset.video);
  button.closest('.video-card-actions').hidden = false;
  let timer;
  let pending = false;
  button.hidden = false;
  setCardShareLabel(button);
  button.addEventListener('click', async () => {
    if (pending || player.open || shareDialog.open) return;
    const revision = ++cardShareRevision;
    const initialFocus = document.activeElement;
    const startingVisible = shareIsVisible(button);
    const url = 'https://pagina-web-paulinter.onrender.com/#' + button.dataset.video;
    const label = 'Enlace a «' + title + '»';
    clearTimeout(timer);
    status.textContent = '';
    setCardShareLabel(button);
    if (localPreview) {
      showManualShare(label, url, button, previewVideoShareHelp);
      return;
    }
    pending = true;
    try {
      await navigator.clipboard.writeText(url);
      if (revision !== cardShareRevision || player.open || shareDialog.open) return;
      status.textContent = 'Enlace a «' + title + '» copiado.';
      setCardShareLabel(button, 'Copiado');
      timer = setTimeout(() => setCardShareLabel(button), 2200);
    } catch {
      if (revision !== cardShareRevision || player.open || shareDialog.open) return;
      // A delayed denial must not pull a visitor back to a card they have left.
      if ((startingVisible && !shareIsVisible(button)) ||
          (document.activeElement !== button && document.activeElement !== initialFocus)) {
        status.textContent = 'No se pudo copiar. Vuelve a usar Copiar enlace para verlo.';
        setCardShareLabel(button, 'Reintentar');
        return;
      }
      showManualShare(label, url, button);
    } finally {
      pending = false;
    }
  });
  window.addEventListener('hashchange', () => {
    cardShareRevision++;
    clearTimeout(timer);
    status.textContent = '';
    setCardShareLabel(button);
  });
});
const videoDescriptions = videoLinks.map(link => link.getAttribute('aria-describedby') ?? '');
function describeVideoTargets() {
  videoLinks.forEach((link, i) => {
    const targetBadge = link.querySelector('.video-link-target');
    const openedBadge = link.querySelector('.video-last-opened');
    link.setAttribute('aria-describedby', videoDescriptions[i] +
      (location.hash === '#' + link.id ? ' ' + targetBadge.id : '') +
      (!openedBadge.hidden ? ' ' + openedBadge.id : ''));
  });
}
function markLastOpened(index) {
  videoLinks.forEach((link, i) => {
    link.querySelector('.video-last-opened').hidden = i !== index;
  });
  describeVideoTargets();
}
describeVideoTargets();
window.addEventListener('hashchange', describeVideoTargets);
let currentVideo = 0;
let openedFromVideo = 0;
let playerSection = '';
let playerHintTimer;
function playVideo(index) {
  clearTimeout(playerHintTimer);
  currentVideo = index;
  const link = videoLinks[index];
  const title = link.querySelector('h3').textContent;
  resetVideoCopy(title);
  videoCopy.hidden = false;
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
    const actions = link.closest('.video-card').querySelector('.video-card-actions');
    actions.hidden = false;
    actions.querySelector('.card-youtube').hidden = false;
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
  resetVideoCopy();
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
