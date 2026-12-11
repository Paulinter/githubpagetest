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
  const data = { title: 'Paulinter', text: 'Encuentra a Paulinter en sus redes.', url: window.location.href };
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
