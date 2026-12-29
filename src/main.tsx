import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './styles.css';
import { StoreProvider } from './store';
import { App } from './App';
import { handleRedirectReturn } from './lib/google';
import { demarrerServiceWorker } from './lib/miseAJour';

// Retour de la page de connexion Google (connexion par redirection)
const authError = handleRedirectReturn();
if (authError) setTimeout(() => alert(authError), 500);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>
);

// Service worker : application disponible hors connexion
if (import.meta.env.PROD) demarrerServiceWorker();

// Demande au navigateur de ne pas effacer les données locales (photos prises hors ligne…)
navigator.storage?.persist?.().catch(() => {});
