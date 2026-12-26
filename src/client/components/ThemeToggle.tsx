import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';

const THEME_KEY = 'kertin-notes:theme';

type Theme = 'light' | 'dark';

function currentTheme(): Theme {
	if (typeof document === 'undefined') return 'light';
	return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export default function ThemeToggle({ locale }: { locale: Locale }) {
	const [theme, setTheme] = useState<Theme>(currentTheme);
	const c = getCopy(locale);
	const label = theme === 'light' ? c.theme.toDark : c.theme.toLight;

	function toggle() {
		const next: Theme = theme === 'light' ? 'dark' : 'light';
		document.documentElement.dataset.theme = next;
		try {
			window.localStorage.setItem(THEME_KEY, next);
		} catch {
			// Theme changes still apply without persistence.
		}
		setTheme(next);
	}

	return (
		<button type="button" className="theme-toggle" aria-label={label} title={label} onClick={toggle}>
			{theme === 'light' ? <Moon size={17} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
		</button>
	);
}
