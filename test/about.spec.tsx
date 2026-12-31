import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AboutPage from '../src/client/pages/AboutPage';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

const localeCopy = {
	en: {
		prefix: 'Hi, I’m',
		words: ['Kertin', 'an AI full-stack engineer', 'an investment researcher', 'a Markets & AI writer'],
		status: 'Live',
	},
	zh: {
		prefix: '你好，我是',
		words: ['Kertin', '一名 AI 全栈工程师', '一名投资研究者', '一名市场与 AI 写作者'],
		status: '已上线',
	},
	fr: {
		prefix: 'Bonjour, je suis',
		words: ['Kertin', 'un ingénieur full-stack IA', 'un chercheur en investissement', 'un auteur sur les marchés et l’IA'],
		status: 'En ligne',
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
			expect(html).toContain(renderToStaticMarkup(<span className="sr-only">{c.about.typewriterLabel}</span>));
			expect(html).toContain(`<span class="about-typewriter" aria-hidden="true"><span>${expected.words[0]}</span></span>`);
			expect(html).not.toContain('about-typewriter-cursor');
			expect(c.about.headingPrefix).toBe(expected.prefix);
			expect(c.about.typewriterWords).toEqual(expected.words);
			expect(c.about.typewriterWords[0]).toBe('Kertin');
			expect(c.about.typewriterWords).toHaveLength(4);
		}
		expect(getCopy('zh').about.typewriterLabel).toContain('AI 全栈工程师');
		expect(getCopy('fr').about.typewriterLabel).toContain('chercheur en investissement');
		expect(getCopy('en').about.typewriterWords.slice(1).every((word) => /^(?:a|an) /u.test(word))).toBe(true);
		expect(getCopy('zh').about.typewriterWords.slice(1).every((word) => word.startsWith('一名'))).toBe(true);
		expect(getCopy('fr').about.typewriterWords.slice(1).every((word) => word.startsWith('un '))).toBe(true);
	});

	it('keeps the short summary and links, then lists other work, two agents, five Skills and the indicator download', () => {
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
			expect(html).toContain(c.about.skillsIntro);
			expect(html.match(/<h1\b/gu)).toHaveLength(1);
			expect(html.match(/<h2\b/gu)).toHaveLength(5);
			expect(html.match(/class="about-project"/gu)).toHaveLength(2);
			expect(html.indexOf('id="about-projects-title"')).toBeGreaterThan(-1);
			expect(html.indexOf('id="about-projects-title"')).toBeLessThan(html.indexOf('id="about-agents-title"'));
			expect(html).toContain(c.about.projectsLabel);
			expect(html).toContain(c.about.projectsIntro);
			expect(html).toContain('href="https://portfolio-of-superinvestors.kkertin1214.workers.dev/"');
			expect(html).toContain('href="https://jiupeidun.github.io/Zeact/#demos"');
			expect(html).toContain('target="_blank" rel="noreferrer"');
			for (const project of Object.values(c.about.projects)) {
				expect(html).toContain(project.title);
				expect(html).toContain(project.meta);
				expect(html).toContain(project.description);
			}
			expect(html.match(/class="about-agent"/gu)).toHaveLength(2);
			expect(html.match(/class="about-skill"/gu)).toHaveLength(5);
			for (const agent of [c.about.agents.earnings, c.about.agents.fed]) {
				expect(html).toContain(agent.title);
				expect(html).toContain(agent.description);
				expect(html).toContain(agent.status);
				expect(html).toContain(agent.tags.join(' · '));
			}
			expect(html).toContain(`href="${locale === 'en' ? '' : `/${locale}`}/fed-sentiment"`);
			expect(html).not.toContain(`href="${locale === 'en' ? '' : `/${locale}`}/earnings-flash"`);
			expect(html).toContain(`>${expected.status}</span>`);
			for (const skill of c.about.skills) {
				expect(html).toContain(skill.title);
				expect(html).toContain(skill.description);
				expect(html).toContain(`href="/skills/${skill.title}.zip"`);
				expect(html).toContain(`download="${skill.title}.zip"`);
				expect(html).toContain(c.about.downloadSkill);
			}
			expect(html).toContain('href="/skills/kertin-skills.zip"');
			expect(html).toContain(c.about.downloadAll);
			expect(html).toContain(c.about.skillsInstallLabel.replaceAll('&', '&amp;'));
			expect(html).toContain('~/.claude/skills/');
			expect(html).toContain('~/.agents/skills/');
			expect(html).toContain('$DSH_HOME/skills/');
			expect(html).toContain(c.about.indicatorsLabel);
			expect(html).toContain(c.about.indicatorsIntro);
			expect(html.match(/class="about-indicator"/gu)).toHaveLength(1);
			expect(html).toContain(c.about.indicator.title);
			expect(html).toContain(c.about.indicator.description);
			expect(html).toContain(c.about.indicator.meta.join(' · '));
			expect(html).toContain('href="/indicators/kertin-ma-v2.0-statistical-corridor.pine"');
			expect(html).toContain('download="KERTIN MA v2.0 - Statistical Corridor.pine"');
			expect(html).toContain(c.about.downloadIndicator);
			expect(html).toContain('Pine Script v6');
			if (locale === 'en') expect(html).not.toContain('Planned next');
			expect(html).not.toContain('Kertin Research OS');
			expect(html).not.toContain('Selected essays');
			expect(html).not.toContain('THE PUBLIC RECORD');
		}
		expect(getCopy('en').about.indicatorsLabel).toBe('TradingView Indicators');
		expect(getCopy('zh').about.indicatorsLabel).toBe('TradingView 指标');
		expect(getCopy('fr').about.indicatorsLabel).toBe('Indicateurs TradingView');
	});
});
