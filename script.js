const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const shareButton = document.getElementById('share-button');
const shareStatus = document.getElementById('share-status');

shareButton?.addEventListener('click', async () => {
  const data = { title: 'Paulinter', text: 'Encuentra a Paulinter en sus redes.', url: window.location.href };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
    await navigator.clipboard.writeText(data.url);
    shareStatus.textContent = 'Enlace copiado al portapapeles.';
    shareButton.querySelector('span').textContent = 'Copiado';
    window.setTimeout(() => { shareButton.querySelector('span').textContent = 'Compartir'; }, 2200);
  } catch (error) {
    if (error.name !== 'AbortError') shareStatus.textContent = 'No se pudo compartir el enlace.';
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
