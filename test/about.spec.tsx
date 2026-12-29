import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

describe('About page', () => {
	it('places the identity typewriter directly after the greeting', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain('<h1 id="about-title" class="about-typewriter-heading">');
			expect(html).toContain(`<span>${c.about.headingPrefix}</span> <span class="about-typewriter-slot">`);
			expect(html).toContain(`<span class="sr-only">${c.about.typewriterLabel}</span>`);
			expect(html).toContain(`<span class="about-typewriter" aria-hidden="true"><span>${c.about.typewriterWords[0]}</span></span>`);
			expect(html).not.toContain('about-typewriter-cursor');
			expect(c.about.typewriterWords[0]).toBe('Kertin');
			expect(c.about.typewriterWords).toHaveLength(4);
		}
		expect(getCopy('en').about.typewriterWords).toEqual(['Kertin', 'AI full-stack engineer', 'Investment researcher', 'Markets & AI writer']);
	});

	it('keeps only the short summary, contact links and research interests', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain(c.about.lede);
			expect(html).toContain(`<a href="${locale === 'en' ? '/' : `/${locale}`}">${c.about.links.blog}</a>`);
			expect(html).toContain('href="https://github.com/kertin9912"');
			expect(html).toContain('href="mailto:kkertin1214@gmail.com"');
			expect(html).toContain(c.about.interests.label);
			expect(html).toContain(c.about.interests.items.join(' · '));
			expect(html.match(/<h1\b/gu)).toHaveLength(1);
			expect(html.match(/<h2\b/gu)).toHaveLength(1);
			expect(html).not.toContain('<section');
			expect(html).not.toContain('about-record');
			expect(html).not.toContain('scholar-section');
			expect(html).not.toContain('Kertin Research OS');
			expect(html).not.toContain('Earnings Flash Agent');
			expect(html).not.toContain('equity-valuation');
			expect(html).not.toContain('Selected essays');
		}
	});
});
