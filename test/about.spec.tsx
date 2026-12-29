import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

const localeCopy = {
	en: {
		prefix: 'Hi, I’m',
		words: ['Kertin', 'AI full-stack engineer', 'Investment researcher', 'Markets & AI writer'],
		status: 'Next build',
	},
	zh: {
		prefix: '你好，我是',
		words: ['Kertin', 'AI 全栈工程师', '投资研究者', '市场与 AI 写作者'],
		status: '下一步',
	},
	fr: {
		prefix: 'Bonjour, je suis',
		words: ['Kertin', 'ingénieur full-stack IA', 'chercheur en investissement', 'auteur sur les marchés et l’IA'],
		status: 'À venir',
	},
} as const;

describe('About page', () => {
	it('places a fully localized identity typewriter directly after the localized greeting', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const expected = localeCopy[locale];
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain('<h1 id="about-title" class="about-typewriter-heading">');
			expect(html).toContain(`<span>${expected.prefix}</span> <span class="about-typewriter-slot">`);
			expect(html).toContain(`<span class="sr-only">${c.about.typewriterLabel}</span>`);
			expect(html).toContain(`<span class="about-typewriter" aria-hidden="true"><span>${expected.words[0]}</span></span>`);
			expect(html).not.toContain('about-typewriter-cursor');
			expect(c.about.headingPrefix).toBe(expected.prefix);
			expect(c.about.typewriterWords).toEqual(expected.words);
			expect(c.about.typewriterWords[0]).toBe('Kertin');
			expect(c.about.typewriterWords).toHaveLength(4);
		}
		expect(getCopy('zh').about.typewriterLabel).toContain('AI 全栈工程师');
		expect(getCopy('fr').about.typewriterLabel).toContain('chercheur en investissement');
	});

	it('keeps the short summary and links, then lists two agents and five Skills', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale);
			const expected = localeCopy[locale];
			const html = renderToStaticMarkup(<AboutPage locale={locale} />);
			expect(html).toContain(c.about.lede);
			expect(html).toContain(`<a href="${locale === 'en' ? '/' : `/${locale}`}">${c.about.links.blog}</a>`);
			expect(html).toContain('href="https://github.com/kertin9912"');
			expect(html).toContain('href="mailto:kkertin1214@gmail.com"');
			expect(html).toContain(c.about.interests.label);
			expect(html).toContain(c.about.interests.items.join(' · '));
			expect(html.match(/<h1\b/gu)).toHaveLength(1);
			expect(html.match(/<h2\b/gu)).toHaveLength(3);
			expect(html.match(/class="about-agent"/gu)).toHaveLength(2);
			expect(html.match(/class="about-skill"/gu)).toHaveLength(5);
			for (const agent of [c.about.agents.earnings, c.about.agents.fed]) {
				expect(html).toContain(agent.title);
				expect(html).toContain(agent.description);
				expect(html).toContain(agent.status);
				expect(html).toContain(agent.tags.join(' · '));
			}
			expect(html).toContain(`>${expected.status}</span>`);
			for (const skill of c.about.skills) {
				expect(html).toContain(skill.title);
				expect(html).toContain(skill.description);
			}
			expect(html).not.toContain('Kertin Research OS');
			expect(html).not.toContain('Selected essays');
			expect(html).not.toContain('THE PUBLIC RECORD');
		}
	});
});
