import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import { essays } from '../src/client/content';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import { routePath } from '../src/client/lib/routes';

const fillCounts = (text: string) => text
	.replace('{essays}', '33')
	.replace('{charts}', '16')
	.replace('{wrong}', '2')
	.replace('{correct}', '1');

const projectNames = [
	'Kertin&#x27;s blog',
	'Rewind',
	'Rivo',
	'Earnings Flash Agent',
	'Fed Pulse Agent',
	'equity-valuation',
	'ai-capex-tracker',
	'watchlist-sentinel',
	'report-writer',
	'research-mcp',
];

const selectedSlugs = [
	'ai-milestones-2026',
	'trump-2-0',
	'hormuz-strait-oil-shock-and-2027-surplus',
	'powell-and-warsh-two-fed-chairs',
	'nvda-q2-fy2027-results',
	'equity-valuation',
];

describe('About page', () => {
	it('renders the localized profile, typewriter identities and research interests', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain(`<h1 id="about-title">${c.about.heading}</h1>`);
			expect(html).toContain('class="about-typewriter-line"');
			expect(html).toContain(`<span class="sr-only">${c.about.typewriterLabel}</span>`);
			expect(html).toContain(`<span>${c.about.roles[0]}</span>`);
			expect(html).not.toContain('about-typewriter-cursor');
			expect(html).toContain(c.about.interests.label);
			expect(html).toContain(c.about.interests.items.join(' · '));
			expect(html).toContain(c.about.story.label);
			expect(html).toContain(fillCounts(c.about.story.paragraphs[1]));
			expect(html).not.toContain('about-record');
			expect(html).not.toContain('<dd>');
			expect(html).not.toContain('THE PUBLIC RECORD');
			expect(html).toContain('href="https://github.com/kertin9912"');
			expect(html).toContain('href="mailto:kkertin1214@gmail.com"');
		}
	});

	it('lists the existing infrastructure, two planned agents, five Skills and selected writing', () => {
		for (const locale of LOCALES) {
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			for (const name of projectNames) expect(html, `${locale}: ${name}`).toContain(name);
			expect(html.match(/class="scholar-entry"/gu)).toHaveLength(5);
			expect(html.match(/class="scholar-skill"/gu)).toHaveLength(5);
			expect(html.match(/class="scholar-paper"/gu)).toHaveLength(6);
			expect(html).toContain('https://kertin9912.github.io/rewind');
			expect(html).toContain('https://github.com/Jiupeidun/Rivo');
			for (const slug of selectedSlugs) {
				expect(html).toContain(`href="${routePath(locale, 'essay', slug)}"`);
				expect(essays.some((essay) => essay.slug === slug)).toBe(true);
			}
		}
	});

	it('does not present prototypes or planned agents as finished work', () => {
		const html = renderToStaticMarkup(<AboutPage locale="en" />);
		expect(html).toContain('scholar-status scholar-status-live">Live</span>');
		expect(html.match(/scholar-status scholar-status-neutral">/gu)).toHaveLength(2);
		expect(html).toContain('scholar-status scholar-status-neutral">Prototype</span>');
		expect(html).toContain('scholar-status scholar-status-neutral">Lab</span>');
		expect(html.match(/scholar-status scholar-status-next">Next build<\/span>/gu)).toHaveLength(2);
		expect(html).not.toContain('about-status');
	});
});
