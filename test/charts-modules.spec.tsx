import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ChartsPage from '../src/client/pages/ChartsPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

describe('Charts page modules', () => {
	it('renders the smaller self-made carousel and the Aside finance media module', () => {
		for (const locale of LOCALES) {
			const copy = getCopy(locale).charts;
			const html = renderToStaticMarkup(<ChartsPage locale={locale} />);
			expect(html).toContain('class="charts-own-section"');
			expect(html).toContain(`<h2 id="own-charts-title">${copy.ownTitle}</h2>`);
			expect(html).toContain(copy.ownIntro);
			expect(html).toContain('class="chart-carousel"');
			expect(html).toContain('class="finance-media-section"');
			expect(html).toContain(`<h2 id="finance-media-title">${copy.asideTitle}</h2>`);
			expect(html).not.toContain('asideIntro');
			expect(html).not.toContain('mediaCount');
			expect(html).not.toContain('Charts, tables and research exhibits');
			expect(html).not.toContain('从 Aside Media 同步的金融图表');
			expect(html).not.toContain('Graphiques, tableaux et documents de recherche');
			expect(html).toContain(copy.mediaLoading);
			expect(html.match(/class="chart-entry"/gu)).toHaveLength(5);
			expect(html.match(/<h3 class="chart-title">/gu)).toHaveLength(5);
			expect(html).not.toContain('class="market-price"');
		}
	});
});
