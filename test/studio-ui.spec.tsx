import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parseRoute, routePath } from '../src/client/lib/routes';
import StudioPage from '../src/client/pages/StudioPage';

describe('hidden Studio route', () => {
	it('keeps the editing route out of the public navigation and never server-renders the editor', () => {
		expect(parseRoute('/studio')).toEqual({ locale: 'en', page: 'studio' });
		expect(parseRoute('/zh/studio')).toEqual({ locale: 'zh', page: 'studio' });
		expect(routePath('en', 'studio')).toBe('/studio');
		const html = renderToStaticMarkup(<StudioPage locale="en" />);
		expect(html).toContain('class="studio-page"');
		expect(html).toContain('正在打开写作台');
		expect(html).not.toContain('新增文章');
		expect(html).not.toContain('studio-login-form');
	});
});
