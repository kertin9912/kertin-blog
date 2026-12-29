import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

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

describe('About me page', () => {
	it('renders the localized introduction and verified public-record counts', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain(`<h1 id="about-title">${c.about.heading}</h1>`);
			expect(html).toContain(c.about.story.title);
			expect(html.match(/<dd>/gu)).toHaveLength(4);
			for (const value of ['33', '16', '6', '3']) expect(html).toContain(`<dd>${value}</dd>`);
			expect(html).toContain(fillCounts(c.about.record.note));
			expect(html).toContain('href="https://github.com/kertin9912"');
			expect(html).toContain('href="mailto:kkertin1214@gmail.com"');
		}
	});
	it('lists the existing foundation, the two planned agents and all five Skills', () => {
		for (const locale of LOCALES) {
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			for (const name of projectNames) expect(html, `${locale}: ${name}`).toContain(name);
			expect(html.match(/<article class="about-card">/gu)).toHaveLength(3);
			expect(html.match(/<article class="about-card about-agent-card">/gu)).toHaveLength(2);
			expect(html.match(/<li class="about-skill">/gu)).toHaveLength(5);
			expect(html).toContain('https://kertin9912.github.io/rewind');
			expect(html).toContain('https://github.com/Jiupeidun/Rivo');
		}
	});
	it('does not present prototypes or planned agents as finished work', () => {
		const html = renderToStaticMarkup(<AboutPage locale="en" />);
		expect(html).toContain('about-status-live">Live</span>');
		expect(html.match(/about-status-neutral">/gu)).toHaveLength(2);
		expect(html).toContain('about-status-neutral">Prototype</span>');
		expect(html).toContain('about-status-neutral">Lab</span>');
		expect(html.match(/about-status-next">Next build<\/span>/gu)).toHaveLength(2);
	});
});
