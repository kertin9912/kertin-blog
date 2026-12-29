import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import AppErrorBoundary from './components/AppErrorBoundary';
import { injectGlobalStyles } from './styles/global';

injectGlobalStyles();

const RELOAD_MARKER = 'kertin-blog:chunk-reload';

// A deploy replaces hashed chunks, so an old page can ask for a file that no
// longer exists. Reload once to pick up the current entry document.
window.addEventListener('vite:preloadError', (event) => {
	event.preventDefault();
	try {
		if (window.sessionStorage.getItem(RELOAD_MARKER)) return;
		window.sessionStorage.setItem(RELOAD_MARKER, '1');
	} catch {
		return;
	}
	window.location.reload();
});

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<AppErrorBoundary>
			<App />
		</AppErrorBoundary>
	</StrictMode>,
);
