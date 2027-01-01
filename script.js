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
const selectManualUrl = document.getElementById('share-select-url');
const shareRetryStatus = document.getElementById('share-retry-status');
const manualNative = document.getElementById('share-native');
let manualNativeGeneration = 0;
let manualNativePending = false;
function syncManualNative() {
  manualNative.hidden = location.protocol === 'file:' || typeof navigator.share !== 'function';
  if (manualNativePending) manualNative.setAttribute('aria-busy', 'true');
  else manualNative.removeAttribute('aria-busy');
  if (manualNativePending || pendingShareRetry) manualNative.setAttribute('aria-disabled', 'true');
  else manualNative.removeAttribute('aria-disabled');
  manualNative.textContent = manualNativePending ? 'Compartiendo…'
    : pendingShareRetry ? 'En curso…' : 'Compartir con otra app';
  if (manualNativePending) shareRetry.setAttribute('aria-disabled', 'true');
  else if (!pendingShareRetry) shareRetry.removeAttribute('aria-disabled');
}
let retryRequest = 0;
let pendingShareRetry = null;
function showRetryPending() {
  shareRetry.setAttribute('aria-disabled', 'true');
  shareRetry.setAttribute('aria-busy', 'true');
  shareRetry.textContent = pendingShareRetry.request === retryRequest ? 'Copiando…' : 'En curso…';
  shareRetryStatus.textContent = pendingShareRetry.request === retryRequest
    ? 'Copiando enlace…'
    : 'Copiando ' + pendingShareRetry.label + '… Espera antes de copiar el enlace actual.';
  syncManualNative();
}
function clearRetryPending() {
  shareRetry.textContent = 'Copiar enlace';
  shareRetry.removeAttribute('aria-disabled');
  shareRetry.removeAttribute('aria-busy');
  syncManualNative();
}
function resetShareRetry() {
  retryRequest++;
  selectManualUrl.hidden = true;
  shareRetryStatus.textContent = '';
  shareRetry.hidden = typeof navigator.clipboard?.writeText !== 'function';
  if (pendingShareRetry) showRetryPending();
  else clearRetryPending();
}
shareRetry.addEventListener('click', async () => {
  if (!shareDialog.open || pendingShareRetry || automaticShare) return;
  const request = ++retryRequest;
  selectManualUrl.hidden = true;
  const url = shareUrl.value;
  const rawLabel = shareUrlLabel.textContent;
  const label = rawLabel.charAt(0).toLowerCase() + rawLabel.slice(1);
  pendingShareRetry = { request, label, url };
  showRetryPending();
  let copied = false;
  try {
    await navigator.clipboard.writeText(url);
    copied = true;
  } catch {
    // The manual field always remains usable.
  } finally {
    pendingShareRetry = null;
    clearRetryPending();
  }
  if (!shareDialog.open) return;
  if (request !== retryRequest && shareUrl.value !== url) {
    shareRetryStatus.textContent = (copied ? 'Se copió ' : 'No se copió ') + label +
      '. Ya puedes copiar el enlace actual.';
    return;
  }
  shareRetryStatus.textContent = copied ? 'Enlace copiado al portapapeles.'
    : (request === retryRequest ? 'No se pudo copiar. Pulsa Marcar enlace y elige Copiar.'
      : 'No se pudo copiar. Selecciona el campo y elige Copiar.');
  // A late result for a previously closed dialog must not reveal a stale shortcut.
  selectManualUrl.hidden = copied || request !== retryRequest;
});
selectManualUrl.addEventListener('click', () => {
  if (!shareDialog.open || selectManualUrl.hidden) return;
  shareUrl.focus({preventScroll:true});
  shareUrl.select();
  // Bring the URL itself into view, without scrolling the document behind the dialog.
  const body = shareUrl.closest('.share-body');
  const visible = body.getBoundingClientRect();
  const field = shareUrl.getBoundingClientRect();
  if (field.top < visible.top || field.bottom > visible.bottom) {
    body.scrollTop += field.top - visible.top;
  }
});
shareUrl.addEventListener('focus', () => shareUrl.select());
// Keep a primary click from collapsing the selected read-only URL into a caret.
shareUrl.addEventListener('mousedown', event => {
  if (event.button !== 0) return;
  event.preventDefault();
  shareUrl.focus({ preventScroll: true });
  shareUrl.select();
});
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
  syncShareScope();
  manualShareTrigger = trigger;
  manualNativeGeneration++;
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
// Menu, video card and player must not write different URLs concurrently.
// This also covers a pending native share before its clipboard fallback.
let automaticShare = null;
function syncAutomaticShare() {
  const controls = [
    [shareButton, 'menu', () => setShareLabel()],
    ...cardShares.map(button => [button, 'card', () => setCardShareLabel(button)]),
    [videoCopy, 'video', () => setVideoCopyLabel()],
    [profileQrCopy, 'profile', () => setProfileQrCopyLabel()],
    [profileQrNative, 'profile-native', () => setProfileQrNativeLabel()],
  ];
  for (const [button, owner, restore] of controls) {
    const blocked = automaticShare && automaticShare.owner !== owner;
    if (blocked) {
      button.dataset.crossCopyBlocked = 'true';
      const message = 'En curso: «' + automaticShare.label + '». Espera para compartir el enlace actual.';
      button.querySelector('span').textContent = 'En curso…';
      button.setAttribute('aria-disabled', 'true');
      button.setAttribute('aria-label', message);
      button.title = message;
    } else if (button.dataset.crossCopyBlocked) {
      delete button.dataset.crossCopyBlocked;
      button.removeAttribute('aria-disabled');
      button.removeAttribute('title');
      restore();
    }
  }
}
function beginAutomaticShare(owner, label) {
  automaticShare = { owner, label };
  syncAutomaticShare();
}
function endAutomaticShare(owner) {
  if (automaticShare?.owner !== owner) return;
  automaticShare = null;
  syncAutomaticShare();
}
// Sharing the visible fallback URL is an explicit second action, never a
// silent replacement for copy. No clipboard operation runs concurrently.
manualNative.addEventListener('click', async () => {
  if (manualNative.hidden || !shareDialog.open || pendingShareRetry || automaticShare || manualNativePending) return;
  const generation = manualNativeGeneration;
  const url = shareUrl.value;
  const label = shareUrlLabel.textContent;
  manualNativePending = true;
  shareRetryStatus.textContent = '';
  syncManualNative();
  beginAutomaticShare('manual-native', label);
  let message = '';
  try {
    await navigator.share({ title: label + ' · Paulinter', url });
    message = 'Solicitud de compartir completada.';
  } catch (error) {
    message = error?.name === 'AbortError'
      ? 'Compartir cancelado. Puedes copiar el enlace.'
      : 'No se pudo compartir. Puedes copiar el enlace.';
  } finally {
    manualNativePending = false;
    syncManualNative();
    endAutomaticShare('manual-native');
  }
  if (shareDialog.open && generation === manualNativeGeneration && url === shareUrl.value) {
    shareRetryStatus.textContent = message;
  }
});
shareDialog.addEventListener('close', () => { manualNativeGeneration++; });
let labelTimer;
let shareRevision = 0;
let sharedSectionHash = location.hash;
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
  syncShareScope();
  if (shareInProgress || shareDialog.open || automaticShare) return;
  shareInProgress = true;
  const revision = shareRevision;
  const startingFocus = document.activeElement;
  const startingVisible = shareIsVisible();
  shareStatus.textContent = '';
  clearTimeout(labelTimer);
  setSharePendingLabel();
  const section = sectionNames.get(location.hash);
  // Keep shared links valid after a temporary preview expires.
  const baseUrl = 'https://pagina-web-paulinter.onrender.com/';
  const data = {
    title: section ? section + ' · Paulinter' : 'Paulinter',
    text: section ? undefined : 'Encuentra a Paulinter en sus redes.',
    url: baseUrl + (section ? location.hash : ''),
  };
  try {
    if (pendingShareRetry) {
      showManualShare(section ? 'Enlace a «' + section + '»' : 'Enlace de la página', data.url, shareButton,
        location.protocol === 'file:' && videoNames.has(location.hash) ? previewVideoShareHelp : defaultShareHelp);
      return;
    }
    if (location.protocol === 'file:' && videoNames.has(location.hash)) {
      showManualShare('Enlace a «' + section + '»', data.url, shareButton, previewVideoShareHelp);
      return;
    }
    beginAutomaticShare('menu', section || 'Perfil de Paulinter');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        syncShareScope();
        if (error?.name === 'AbortError' || revision !== shareRevision) return;
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      syncShareScope();
      if (revision !== shareRevision) return;
      shareStatus.textContent = section ? 'Enlace a «' + section + '» copiado.' : 'Enlace copiado al portapapeles.';
      setShareLabel('Copiado');
      labelTimer = window.setTimeout(() => setShareLabel(), 2200);
    } catch {
      syncShareScope();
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
    syncShareScope();
    shareInProgress = false;
    shareButton.removeAttribute('aria-busy');
    shareButton.removeAttribute('aria-disabled');
    // Preserve a successful copy or retry message. A canceled, stale, or
    // manually handled operation returns to the current section's label.
    if (shareButton.querySelector('span').textContent === 'En curso…') {
      shareStatus.textContent = '';
      setShareLabel();
    }
    endAutomaticShare('menu');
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
  if (shareButton.dataset.crossCopyBlocked) return;
  shareButton.querySelector('span').textContent = text === 'Compartir' ? visible : text;
  shareButton.setAttribute('aria-label', label);
  shareButton.title = label;
}
function setSharePendingLabel() {
  setShareLabel('En curso…');
  const label = 'Compartir en curso. Espera a que termine.';
  shareButton.setAttribute('aria-label', label);
  shareButton.title = label;
  shareButton.setAttribute('aria-busy', 'true');
  shareButton.setAttribute('aria-disabled', 'true');
  shareStatus.textContent = 'Compartiendo enlace…';
}
function markCurrentSection() {
  if (shareInProgress) setSharePendingLabel();
  else setShareLabel();
  for (const link of sectionLinks) {
    if (link.hash === (videoNames.has(location.hash) ? '#videos' : location.hash)) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
// A navigation changes location.hash before its queued hashchange event.
// Reconcile in the initiating action as well, so that an event for the
// current destination cannot dismiss a newly opened share dialog.
function syncShareScope() {
  if (sharedSectionHash === location.hash) return;
  sharedSectionHash = location.hash;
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
}
window.addEventListener('hashchange', syncShareScope);
markCurrentSection();

// Load the privacy-enhanced player only when the visitor selects a video.
const player = document.getElementById('player');
const screenArea = document.getElementById('screen');
const watchLink = document.getElementById('watch-link');
const nextVideo = document.getElementById('next-video');
const nextVideoTop = document.getElementById('next-video-top');
const playerTopActions = nextVideoTop.parentElement;
const videoPosition = document.getElementById('video-position');
const localPreview = location.protocol === 'file:';
const videoLinks = [...document.querySelectorAll('.video')];
const videoCopy = document.getElementById('share-video');
const videoCopyStatus = document.getElementById('video-share-status');
let videoCopyRevision = 0;
let videoCopyTimer;
let pendingVideoCopy = null;
function clearVideoCopyPending() {
  videoCopy.removeAttribute('aria-busy');
  if (!videoCopy.dataset.crossCopyBlocked) {
    videoCopy.removeAttribute('aria-disabled');
    videoCopy.removeAttribute('title');
  }
}
let currentVideoTitle = '';
function setVideoCopyLabel(text = 'Copiar enlace') {
  if (videoCopy.dataset.crossCopyBlocked) return;
  videoCopy.querySelector('span').textContent = text;
  videoCopy.setAttribute('aria-label', (text === 'Copiar enlace' ? '' : text + '. ') +
    'Copiar enlace al video: ' + currentVideoTitle);
}
function showVideoCopyPending() {
  videoCopy.setAttribute('aria-busy', 'true');
  videoCopy.setAttribute('aria-disabled', 'true');
  const sameView = pendingVideoCopy.revision === videoCopyRevision;
  const label = 'Copiando enlace a «' + pendingVideoCopy.title + '»' +
    (sameView ? '…' : '. Espera para copiar el video actual.');
  setVideoCopyLabel(sameView ? 'Copiando…' : 'En curso…');
  videoCopy.setAttribute('aria-label', label);
  videoCopy.title = label;
  videoCopyStatus.textContent = label;
}
function resetVideoCopy(title = currentVideoTitle) {
  videoCopyRevision++;
  clearTimeout(videoCopyTimer);
  currentVideoTitle = title;
  videoCopyStatus.textContent = '';
  if (pendingVideoCopy) showVideoCopyPending();
  else {
    clearVideoCopyPending();
    setVideoCopyLabel();
  }
}
videoCopy.addEventListener('click', async () => {
  if (!player.open || shareDialog.open || pendingVideoCopy || automaticShare) return;
  const revision = ++videoCopyRevision;
  const startingFocus = document.activeElement;
  const startingVisible = shareIsVisible(videoCopy);
  const url = 'https://pagina-web-paulinter.onrender.com/#' + videoLinks[currentVideo].id;
  const label = 'Enlace a «' + currentVideoTitle + '»';
  clearTimeout(videoCopyTimer);
  videoCopyStatus.textContent = '';
  setVideoCopyLabel();
  if (localPreview || pendingShareRetry) {
    showManualShare(label, url, videoCopy, localPreview ? previewVideoShareHelp : defaultShareHelp);
    return;
  }
  pendingVideoCopy = { revision, title: currentVideoTitle };
  showVideoCopyPending();
  beginAutomaticShare('video', currentVideoTitle);
  try {
    await navigator.clipboard.writeText(url);
    if (revision !== videoCopyRevision || !player.open) {
      if (player.open) videoCopyStatus.textContent = 'Se copió el enlace a «' + pendingVideoCopy.title + '». Ya puedes copiar el video actual.';
      return;
    }
    videoCopyStatus.textContent = 'Enlace al video copiado.';
    setVideoCopyLabel('Copiado');
    videoCopyTimer = setTimeout(() => setVideoCopyLabel(), 2200);
  } catch {
    if (revision !== videoCopyRevision || !player.open) {
      if (player.open) videoCopyStatus.textContent = 'No se copió el enlace a «' + pendingVideoCopy.title + '». Ya puedes copiar el video actual.';
      return;
    }
    // Do not interrupt the video again if the visitor has scrolled away.
    if ((startingVisible && !shareIsVisible(videoCopy)) ||
        (document.activeElement !== videoCopy && document.activeElement !== startingFocus)) {
      videoCopyStatus.textContent = 'No se pudo copiar. Vuelve a usar Copiar enlace para verlo.';
      setVideoCopyLabel('Reintentar');
      return;
    }
    setVideoCopyLabel();
    videoCopyStatus.textContent = '';
    showManualShare(label, url, videoCopy);
  } finally {
    pendingVideoCopy = null;
    clearVideoCopyPending();
    if (['Copiando…', 'En curso…'].includes(videoCopy.querySelector('span').textContent)) setVideoCopyLabel();
    endAutomaticShare('video');
  }
});
// Share a specific video from its card without starting playback or contacting YouTube.
let cardShareRevision = 0;
let cardShareHash = location.hash;
const cardShareScopeResets = [];
function syncCardShareScope() {
  if (cardShareHash === location.hash) return;
  cardShareHash = location.hash;
  cardShareRevision++;
  cardShareScopeResets.forEach(reset => reset());
}
let pendingCardShare = null;
const cardShares = [...document.querySelectorAll('.card-share')];
function setCardShareLabel(button, text = 'Copiar enlace') {
  if (button.dataset.crossCopyBlocked || (pendingCardShare && text === 'Copiar enlace')) return;
  const title = videoNames.get('#' + button.dataset.video);
  button.querySelector('span').textContent = text;
  button.setAttribute('aria-label', (text === 'Copiar enlace' ? '' : text + '. ') + 'Copiar enlace al video: ' + title);
}
function showCardSharePending() {
  if (!pendingCardShare) return;
  cardShares.forEach(button => {
    const active = button === pendingCardShare;
    button.setAttribute('aria-disabled', 'true');
    if (active) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
    setCardShareLabel(button, active ? 'Copiando…' : 'En curso…');
    if (!active) button.setAttribute('aria-label', 'Espera a que termine la copia del otro video. ' +
      'Copiar enlace al video: ' + videoNames.get('#' + button.dataset.video));
  });
}
function clearCardSharePending() {
  pendingCardShare = null;
  cardShares.forEach(button => {
    button.removeAttribute('aria-disabled');
    button.removeAttribute('aria-busy');
    if (['Copiando…', 'En curso…'].includes(button.querySelector('span').textContent)) setCardShareLabel(button);
  });
}
if (typeof shareDialog.showModal === 'function') cardShares.forEach(button => {
  const status = button.nextElementSibling;
  const title = videoNames.get('#' + button.dataset.video);
  button.closest('.video-card-actions').hidden = false;
  let timer;
  button.hidden = false;
  setCardShareLabel(button);
  button.addEventListener('click', async () => {
    // Reconcile before starting: hashchange may still be queued.
    syncCardShareScope();
    if (pendingCardShare || player.open || shareDialog.open || automaticShare) return;
    const revision = ++cardShareRevision;
    const initialFocus = document.activeElement;
    const startingVisible = shareIsVisible(button);
    const url = 'https://pagina-web-paulinter.onrender.com/#' + button.dataset.video;
    const label = 'Enlace a «' + title + '»';
    clearTimeout(timer);
    status.textContent = '';
    setCardShareLabel(button);
    if (localPreview || pendingShareRetry) {
      showManualShare(label, url, button, localPreview ? previewVideoShareHelp : defaultShareHelp);
      return;
    }
    pendingCardShare = button;
    cardShares.forEach(card => { if (card !== button) card.nextElementSibling.textContent = ''; });
    status.textContent = 'Copiando enlace a «' + title + '»…';
    showCardSharePending();
    beginAutomaticShare('card', title);
    try {
      await navigator.clipboard.writeText(url);
      syncCardShareScope();
      if (revision !== cardShareRevision || player.open || shareDialog.open) {
        status.textContent = '';
        return;
      }
      status.textContent = 'Enlace a «' + title + '» copiado.';
      setCardShareLabel(button, 'Copiado');
      timer = setTimeout(() => setCardShareLabel(button), 2200);
    } catch {
      syncCardShareScope();
      if (revision !== cardShareRevision || player.open || shareDialog.open) {
        status.textContent = '';
        return;
      }
      // A delayed denial must not pull a visitor back to a card they have left.
      if ((startingVisible && !shareIsVisible(button)) ||
          (document.activeElement !== button && document.activeElement !== initialFocus)) {
        status.textContent = 'No se pudo copiar. Vuelve a usar Copiar enlace para verlo.';
        setCardShareLabel(button, 'Reintentar');
        return;
      }
      status.textContent = '';
      setCardShareLabel(button);
      showManualShare(label, url, button);
    } finally {
      clearCardSharePending();
      endAutomaticShare('card');
    }
  });
  cardShareScopeResets.push(() => {
    clearTimeout(timer);
    status.textContent = pendingCardShare === button ? 'Copiando enlace a «' + title + '»…' : '';
    if (pendingCardShare) showCardSharePending();
    else setCardShareLabel(button);
  });
});
window.addEventListener('hashchange', syncCardShareScope);

// The QR always points to the complete profile, not the currently selected section.
const profileQrCopy = document.getElementById('profile-qr-copy');
const profileQrDetails = profileQrCopy.closest('details');
const profileQrCopyStatus = document.getElementById('profile-qr-copy-status');
const profileQrUrl = profileQrDetails.querySelector('.profile-qr-info a').href;
let profileQrCopyTimer;
function setProfileQrCopyLabel(text = 'Copiar enlace de mi página') {
  if (profileQrCopy.dataset.crossCopyBlocked) return;
  profileQrCopy.querySelector('span').textContent = text === 'Copiar enlace de mi página' ? 'Copiar enlace' : text;
  profileQrCopy.setAttribute('aria-label', text === 'Copiar enlace de mi página' ? text :
    text + '. Copiar enlace de mi página');
}
if (typeof shareDialog.showModal === 'function') {
  profileQrCopy.hidden = false;
  setProfileQrCopyLabel();
  profileQrCopy.addEventListener('click', async () => {
    syncShareScope();
    if (automaticShare || player.open || shareDialog.open || !profileQrDetails.open) return;
    clearTimeout(profileQrCopyTimer);
    profileQrCopyStatus.textContent = '';
    setProfileQrCopyLabel();
    const label = 'Enlace de la página';
    if (localPreview || pendingShareRetry) {
      showManualShare(label, profileQrUrl, profileQrCopy);
      return;
    }
    const revision = shareRevision;
    const startingFocus = document.activeElement;
    const startingVisible = shareIsVisible(profileQrCopy);
    const stillHere = () => revision === shareRevision && profileQrDetails.open && !player.open && !shareDialog.open &&
      (!startingVisible || shareIsVisible(profileQrCopy)) &&
      (document.activeElement === startingFocus || document.activeElement === profileQrCopy);
    setProfileQrCopyLabel('Copiando…');
    profileQrCopy.setAttribute('aria-disabled', 'true');
    profileQrCopy.setAttribute('aria-busy', 'true');
    profileQrCopyStatus.textContent = 'Copiando enlace de la página…';
    beginAutomaticShare('profile', 'Perfil de Paulinter');
    try {
      await navigator.clipboard.writeText(profileQrUrl);
      syncShareScope();
      if (stillHere()) {
        profileQrCopyStatus.textContent = 'Enlace de la página copiado.';
        setProfileQrCopyLabel('Copiado');
        profileQrCopyTimer = setTimeout(() => setProfileQrCopyLabel(), 2200);
      }
    } catch {
      syncShareScope();
      if (stillHere()) {
        setProfileQrCopyLabel();
        profileQrCopyStatus.textContent = '';
        showManualShare(label, profileQrUrl, profileQrCopy);
      } else {
        profileQrCopyStatus.textContent = 'No se pudo copiar el enlace de la página.';
      }
    } finally {
      profileQrCopy.removeAttribute('aria-disabled');
      profileQrCopy.removeAttribute('aria-busy');
      if (profileQrCopy.querySelector('span').textContent === 'Copiando…') {
        setProfileQrCopyLabel();
        profileQrCopyStatus.textContent = '';
      }
      endAutomaticShare('profile');
    }
  });
}



// Share the exact public root through the device's own picker, if available.
// Cancellation is not an error: do not copy or send anything automatically.
const profileQrNative = document.getElementById('profile-qr-native');
let profileQrNativeGeneration = 0;
function setProfileQrNativeLabel(text = 'Compartir con otra app') {
  if (profileQrNative.dataset.crossCopyBlocked) return;
  profileQrNative.querySelector('span').textContent = text;
  profileQrNative.setAttribute('aria-label', text === 'Compartir con otra app' ? text : text + '. Compartir con otra app');
}
new MutationObserver(records => {
  if (records.some(record => record.oldValue !== null)) profileQrNativeGeneration++;
}).observe(profileQrDetails, {attributes: true, attributeFilter: ['open'], attributeOldValue: true});
if (!localPreview && typeof navigator.share === 'function' && typeof shareDialog.showModal === 'function') {
  profileQrNative.hidden = false;
  setProfileQrNativeLabel();
  profileQrNative.addEventListener('click', async () => {
    syncShareScope();
    if (automaticShare || player.open || shareDialog.open || !profileQrDetails.open) return;
    if (pendingShareRetry) {
      showManualShare('Enlace de la página', profileQrUrl, profileQrNative);
      return;
    }
    const generation = ++profileQrNativeGeneration;
    const revision = shareRevision;
    const focus = document.activeElement;
    const visible = shareIsVisible(profileQrNative);
    const stillHere = () => generation === profileQrNativeGeneration && revision === shareRevision &&
      profileQrDetails.open && !player.open && !shareDialog.open &&
      (!visible || shareIsVisible(profileQrNative)) &&
      (document.activeElement === focus || document.activeElement === profileQrNative);
    setProfileQrNativeLabel('Compartiendo…');
    profileQrNative.setAttribute('aria-busy','true');
    profileQrNative.setAttribute('aria-disabled','true');
    beginAutomaticShare('profile-native', 'Perfil de Paulinter');
    try {
      await navigator.share({title: 'Paulinter', text: 'Conoce la página de Paulinter.', url: profileQrUrl});
    } catch (error) {
      syncShareScope();
      if (error?.name !== 'AbortError' && stillHere()) {
        showManualShare('Enlace de la página', profileQrUrl, profileQrNative,
          'El menú de compartir no está disponible. ' + defaultShareHelp);
      }
    } finally {
      profileQrNative.removeAttribute('aria-busy');
      profileQrNative.removeAttribute('aria-disabled');
      setProfileQrNativeLabel();
      endAutomaticShare('profile-native');
    }
  });
}

// A QR enlarged by the user's text settings can become taller than the
// viewport. Close from its end, or Escape, and visibly restore the summary.
const profileQrSummary = profileQrDetails.querySelector('summary');
const profileQrContent = profileQrDetails.querySelector('.profile-qr-content');
const profileQrClose = profileQrDetails.querySelector('.profile-qr-close');
function closeProfileQr() {
  if (!profileQrDetails.open) return;
  profileQrDetails.open = false;
  profileQrSummary.focus({preventScroll: true});
  const oversized = profileQrSummary.offsetHeight > (window.visualViewport?.height ?? innerHeight);
  profileQrSummary.scrollIntoView({block: oversized ? 'start' : 'nearest', inline: 'nearest', behavior: 'instant'});
}
function syncProfileQrClose() {
  const height = window.visualViewport?.height ?? innerHeight;
  const tall = profileQrSummary.offsetHeight + profileQrContent.offsetHeight > height - 20;
  const retainFocus = document.activeElement === profileQrClose;
  profileQrClose.hidden = !(profileQrDetails.open && (tall || retainFocus));
}
profileQrClose.addEventListener('click', closeProfileQr);
profileQrDetails.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.defaultPrevented || shareDialog.open || !profileQrDetails.open) return;
  event.preventDefault();
  closeProfileQr();
});
profileQrDetails.addEventListener('toggle', syncProfileQrClose);
profileQrClose.addEventListener('blur', syncProfileQrClose);
window.addEventListener('resize', syncProfileQrClose);
window.visualViewport?.addEventListener('resize', syncProfileQrClose);
if (typeof ResizeObserver === 'function') {
  const profileQrObserver = new ResizeObserver(syncProfileQrClose);
  profileQrObserver.observe(profileQrSummary);
  profileQrObserver.observe(profileQrContent);
}
syncProfileQrClose();

// A full scanning view uses the exact same local QR, not another service.
const profileScan = document.getElementById('profile-qr-scan');
const profileScanTrigger = document.getElementById('profile-qr-scan-trigger');
const profileScanClose = document.getElementById('profile-qr-scan-close');
if (typeof profileScan.showModal === 'function') {
  profileScanTrigger.hidden = false;
  profileScanTrigger.addEventListener('click', () => {
    if (!profileQrDetails.open || profileScan.open || player.open || shareDialog.open) return;
    profileScan.showModal();
    profileScan.querySelector('.profile-scan-body').scrollTop = 0;
    profileScanClose.focus({preventScroll:true});
  });
  profileScan.addEventListener('close', () => {
    if (profileScan.open) return;
    const target = profileQrDetails.open ? profileScanTrigger : profileQrSummary;
    target.focus({preventScroll:true});
    const box = target.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? innerHeight);
    if (box.top < top || box.bottom > bottom) target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
  profileQrDetails.addEventListener('toggle', () => {
    if (!profileQrDetails.open && profileScan.open) profileScan.close();
  });
}

const playerAvailable = typeof player.showModal === 'function' && (localPreview || /^https?:$/.test(location.protocol));
// Modified activation keeps the native new-tab link. Ordinary activation opens
// a dialog, so don't announce the fallback's new-tab description in that mode.
const videoDescriptions = videoLinks.map(link => (link.getAttribute('aria-describedby') ?? '')
  .split(/\s+/).filter(id => id && (!playerAvailable || id !== 'external-new-tab')).join(' '));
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
const playerRecovery = document.getElementById('player-recovery');
const retryPlayer = document.getElementById('retry-player');
const retryPlayerStatus = document.getElementById('retry-player-status');
function loadEmbeddedVideo(link, title) {
  clearTimeout(playerHintTimer);
  const id = new URL(link.href).searchParams.get('v');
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
      loading.textContent = 'Si no carga, prueba «Abrir en YouTube» o «¿No se reproduce?».';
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
retryPlayer.addEventListener('click', () => {
  if (!player.open || localPreview || shareDialog.open || playerRecovery.hidden) return;
  const link = videoLinks[currentVideo];
  retryPlayerStatus.textContent = 'Recargando el reproductor de «' + link.querySelector('h3').textContent + '».';
  // Only replace the iframe, not the video title, navigation or copy state.
  loadEmbeddedVideo(link, link.querySelector('h3').textContent);
});
// An explicit return after retrying: do not change or reload the iframe.
document.getElementById('return-player').addEventListener('click', () => {
  if (!player.open || localPreview || shareDialog.open || playerRecovery.hidden || !playerRecovery.open) return;
  document.getElementById('playing').focus({ preventScroll: true });
  player.scrollTop = 0;
});
function playVideo(index) {
  clearTimeout(playerHintTimer);
  currentVideo = index;
  const link = videoLinks[index];
  const title = link.querySelector('h3').textContent;
  resetVideoCopy(title);
  videoCopy.hidden = false;
  playerRecovery.hidden = localPreview;
  playerRecovery.open = false;
  retryPlayerStatus.textContent = '';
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
  nextVideoTop.hidden = nextVideo.hidden;
  nextVideoTop.firstElementChild.textContent = nextAction;
  nextVideoTop.setAttribute('aria-label', nextAction + ': ' + nextTitle);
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
    loadEmbeddedVideo(link, title);
  }
  if (!player.open) {
    openedFromVideo = index;
    playerSection = location.hash;
    player.showModal();
    // A closed dialog can retain its previous scroll position.
    // Each new opening begins at the title, with Close still focused.
    player.scrollTop = 0;
  }
  markLastOpened(index);
  syncTopVideoAction();
}
if (playerAvailable) {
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
// Only add the upper shortcut if reaching the lower action would need scrolling.
function syncTopVideoAction() {
  if (!player.open || nextVideo.hidden) return;
  const needed = nextVideo.getBoundingClientRect().bottom + player.scrollTop
    - playerTopActions.getBoundingClientRect().height > player.getBoundingClientRect().bottom + 2;
  playerTopActions.toggleAttribute('data-needed', needed);
}
window.addEventListener('resize', syncTopVideoAction);
if (typeof ResizeObserver === 'function') {
  let queued = false;
  const observer = new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; syncTopVideoAction(); });
  });
  [player, player.querySelector('header'), screenArea, player.querySelector('footer')].forEach(el => observer.observe(el));
}
function switchToNextVideo() {
  playVideo((currentVideo + 1) % videoLinks.length);
  // If we navigated from a scrolled footer, show the new video's title
  // and start of the player again. Keep focus on Next when all fits.
  if (player.scrollTop > 0) {
    document.getElementById('playing').focus({ preventScroll: true });
    player.scrollTop = 0;
  }
}
nextVideo.addEventListener('click', switchToNextVideo);
nextVideoTop.addEventListener('click', switchToNextVideo);
document.getElementById('close-video').addEventListener('click', () => player.close());
player.addEventListener('close', () => {
  if (player.open) return;
  resetVideoCopy();
  playerRecovery.open = false;
  playerRecovery.hidden = true;
  retryPlayerStatus.textContent = '';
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

// Offer direct positions only when the original panorama needs horizontal scrolling.
{
  const bannerDetails = document.querySelector('.banner-zoom');
  const bannerRegion = document.querySelector('#banner-zoom-scroll');
  const bannerPositions = document.querySelector('.banner-position-controls');
  const bannerPositionStatus = document.querySelector('#banner-position-status');
  const bannerMap = document.querySelector('.banner-viewport-map');
  const bannerMapLabel = document.querySelector('#banner-map-label');
  const bannerMapWindow = bannerMap?.querySelector('.banner-map-window');
  if (bannerDetails && bannerRegion && bannerPositions && bannerPositionStatus) {
    // Close from the end of the panorama, not only from its summary.
    const bannerSummary = bannerDetails.querySelector('summary');
    const bannerClose = bannerDetails.querySelector('.banner-close-bottom');
    const fitToggle = bannerDetails.querySelector('.banner-fit-toggle');
    const fitHelp = bannerDetails.querySelector('#banner-zoom-help');
    const originalHelp = fitHelp?.textContent;
    const keyboardHelp = originalHelp + ' Con foco en la imagen, Inicio y Fin llevan a sus extremos.';
    let zoomFraction = 0;

    const bannerContent = [...bannerDetails.children].filter(el =>
      el !== bannerClose && el !== bannerPositionStatus);
    const syncBannerClose = () => {
      if (!bannerSummary || !bannerClose) return;
      const height = window.visualViewport?.height ?? innerHeight;
      const start = bannerSummary.getBoundingClientRect().top;
      const end = Math.max(...bannerContent.filter(el => el.getClientRects().length && !el.hidden)
        .map(el => el.getBoundingClientRect().bottom));
      // Avoid duplicating the visible summary when the complete panorama fits.
      // Exclude this button from the measurement to prevent a layout loop.
      bannerClose.hidden = !(bannerDetails.open &&
        (end - start > height - 20 || document.activeElement === bannerClose));
    };
    if (bannerSummary && bannerClose) {
      const closeBanner = () => {
        if (!bannerDetails.open) return;
        bannerDetails.open = false;
        bannerSummary.focus({ preventScroll: true });
        const oversized = bannerSummary.offsetHeight > (window.visualViewport?.height ?? innerHeight);
        bannerSummary.scrollIntoView({ block: oversized ? 'start' : 'nearest', inline: 'nearest', behavior: 'instant' });
      };
      bannerClose.addEventListener('blur', syncBannerClose);
      window.visualViewport?.addEventListener('resize', syncBannerClose);
      bannerClose.addEventListener('click', closeBanner);
      bannerDetails.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !bannerDetails.open || event.defaultPrevented) return;
        event.preventDefault();
        closeBanner();
      });
    }
    const positionButtons = [...bannerPositions.querySelectorAll('button')];
    const syncCurrentPosition = (left, max) => {
      let current = null;
      if (!bannerPositions.hidden && max > 1) {
        const stops = [['start', 0], ['middle', max / 2], ['end', max]];
        const nearest = stops.reduce((a, b) => Math.abs(b[1] - left) < Math.abs(a[1] - left) ? b : a);
        if (Math.abs(nearest[1] - left) <= 1) current = nearest[0];
      }
      for (const button of positionButtons) {
        if (button.dataset.bannerPosition === current) button.setAttribute('aria-current', 'location');
        else button.removeAttribute('aria-current');
      }
    };
    const syncBannerMap = () => {
      const width = bannerRegion.scrollWidth;
      const visible = bannerRegion.clientWidth;
      const max = Math.max(0, width - visible);
      const left = Math.min(Math.max(0, bannerRegion.scrollLeft), max);
      syncCurrentPosition(left, max);
      if (!bannerMap || bannerMap.hidden || !bannerMapWindow || !bannerMapLabel) return;
      const start = 100 * left / width;
      const end = 100 * (left + visible) / width;
      bannerMapWindow.setAttribute('x', String(start));
      bannerMapWindow.setAttribute('width', String(end - start));
      const label = 'Viendo del ' + Math.round(start) + ' al ' + Math.round(end) + ' % del ancho.';
      if (bannerMapLabel.textContent !== label) bannerMapLabel.textContent = label;
    };
    const syncBannerPositions = () => {
      const show = bannerDetails.open && bannerRegion.scrollWidth > bannerRegion.clientWidth + 1;
      if (fitToggle) {
        fitToggle.hidden = !(bannerDetails.open && (
          bannerRegion.clientWidth < 1137 || bannerDetails.hasAttribute('data-fit') || document.activeElement === fitToggle));
      }
      if (!show && bannerDetails.open && bannerPositions.contains(document.activeElement)) {
        bannerRegion.focus({ preventScroll: true });
      }
      bannerPositions.hidden = !show;
      if (bannerMap) bannerMap.hidden = !show;
      if (fitHelp && !bannerDetails.hasAttribute('data-fit')) {
        const help = show ? keyboardHelp : originalHelp;
        if (fitHelp.textContent !== help) fitHelp.textContent = help;
      }
      if (show) syncBannerMap();
      else {
        syncCurrentPosition(0, 0);
        bannerPositionStatus.textContent = '';
      }
      syncBannerClose();
    };
    if (fitToggle && fitHelp) {
      fitToggle.addEventListener('click', () => {
        if (fitToggle.hidden || !bannerDetails.open) return;
        const fitting = bannerDetails.hasAttribute('data-fit');
        if (!fitting) {
          const max = Math.max(0, bannerRegion.scrollWidth - bannerRegion.clientWidth);
          zoomFraction = max ? Math.min(1, Math.max(0, bannerRegion.scrollLeft / max)) : 0;
        }
        bannerDetails.toggleAttribute('data-fit', !fitting);
        fitToggle.setAttribute('aria-pressed', String(!fitting));
        fitHelp.textContent = fitting ? originalHelp :
          'Ahora ves la imagen completa. Pulsa de nuevo para volver al tamaño original y recuperar la zona que estabas viendo.';
        if (fitting) {
          bannerRegion.scrollLeft = zoomFraction * Math.max(0, bannerRegion.scrollWidth - bannerRegion.clientWidth);
        }
        syncBannerPositions();
        bannerPositionStatus.textContent = fitting ? 'Tamaño original del banner.' : 'Banner completo visible.';
      });
      fitToggle.addEventListener('blur', syncBannerPositions);
    }
    bannerDetails.addEventListener('toggle', syncBannerPositions);
    bannerRegion.addEventListener('scroll', syncBannerMap, { passive: true });
    window.addEventListener('resize', syncBannerPositions);
    if (typeof ResizeObserver === 'function') {
      const bannerObserver = new ResizeObserver(syncBannerPositions);
      for (const el of bannerContent) bannerObserver.observe(el);
    }
    const goBannerPosition = position => {
      const max = Math.max(0, bannerRegion.scrollWidth - bannerRegion.clientWidth);
      if (!bannerDetails.open || max <= 1) return false;
      const positions = { start: [0, 'inicio'], middle: [max / 2, 'centro'], end: [max, 'final'] };
      const [left, name] = positions[position];
      bannerRegion.scrollLeft = left;
      syncBannerMap();
      bannerPositionStatus.textContent = 'Vista del ' + name + ' del banner.';
      return true;
    };
    for (const button of bannerPositions.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        if (!bannerPositions.hidden) goBannerPosition(button.dataset.bannerPosition);
      });
    }
    // Home/End navigate horizontally only inside the overflowing panorama.
    // Leave modified shortcuts and all other page keyboard behavior native.
    bannerRegion.addEventListener('keydown', event => {
      if (event.target !== bannerRegion || event.defaultPrevented ||
          event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      const position = event.key === 'Home' ? 'start' : event.key === 'End' ? 'end' : null;
      if (position && goBannerPosition(position)) event.preventDefault();
    });
    syncBannerPositions();
  }
}
