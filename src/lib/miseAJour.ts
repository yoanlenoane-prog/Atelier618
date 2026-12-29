/**
 * Service worker (application disponible hors connexion) et détection des nouvelles versions.
 */
let disponible = false;
const abonnes = new Set<() => void>();

export const miseAJourDisponible = () => disponible;

export function surMiseAJour(f: () => void): () => void {
  abonnes.add(f);
  return () => abonnes.delete(f);
}

export function demarrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  // À la toute première visite, l'arrivée du service worker n'est pas une mise à jour
  let dejaInstallee = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (dejaInstallee) {
      disponible = true;
      abonnes.forEach((f) => f());
    }
    dejaInstallee = true;
  });
  const enregistrer = async () => {
    try {
      const reg = await sw.register('./sw.js', { updateViaCache: 'none' });
      // Application laissée ouverte : on revérifie au retour à l'écran et toutes les heures
      const verifier = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && verifier());
      window.setInterval(verifier, 3_600_000);
    } catch {
      /* hors connexion : l'application continue avec la version installée */
    }
  };
  if (document.readyState === 'complete') enregistrer();
  else window.addEventListener('load', enregistrer);
}
