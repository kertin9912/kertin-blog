import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { injectGlobalStyles } from './styles/global';

injectGlobalStyles();

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
