import '@fontsource-variable/geist';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/noto-serif-sc';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { readStoredLocale } from './lib/locale';
import { pathWithStoredLocale } from './lib/routes';
import { injectGlobalStyles } from './styles/global';

const preferredPath = pathWithStoredLocale(window.location.pathname, readStoredLocale());
if (preferredPath !== window.location.pathname) {
	window.history.replaceState(null, '', `${preferredPath}${window.location.search}${window.location.hash}`);
}

injectGlobalStyles();

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
