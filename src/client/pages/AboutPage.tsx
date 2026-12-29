import { ArrowRight, ArrowUpRight, BookOpen, Code2, FileText, Landmark, Mail, Network, RotateCcw } from 'lucide-react';
import { essays } from '../content/catalog';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

const RECORD_KEYS = ['essays', 'charts', 'filings', 'verdicts'] as const;
const FOUNDATION_ORDER = ['blog', 'rewind', 'rivo'] as const;
const AGENT_ORDER = ['earnings', 'fed'] as const;

const FOUNDATION_ICONS = { blog: BookOpen, rewind: RotateCcw, rivo: Network };
const FOUNDATION_HREFS = {
	blog: null,
	rewind: 'https://kertin9912.github.io/rewind',
	rivo: 'https://github.com/Jiupeidun/Rivo',
} as const;
const AGENT_ICONS = { earnings: FileText, fed: Landmark };
const STATUS_TONES = { blog: 'live', rewind: 'neutral', rivo: 'neutral', earnings: 'next', fed: 'next' } as const;

export default function AboutPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const about = c.about;
	const verdicts = essays.reduce((counts, essay) => {
		if (essay.verdict === 'wrong') counts.wrong += 1;
		if (essay.verdict === 'correct') counts.correct += 1;
		return counts;
	}, { wrong: 0, correct: 0 });
	const values = {
		essays: essays.length,
		charts: 16,
		filings: 6,
		wrong: verdicts.wrong,
		correct: verdicts.correct,
		verdicts: verdicts.wrong + verdicts.correct,
	};
	type Token = keyof typeof values;
	const fill = (text: string) => (Object.keys(values) as Token[]).reduce(
		(result, token) => result.split(`{${token}}`).join(String(values[token])),
		text,
	);
	const home = routePath(locale, 'home');

	return (
		<main id="main" className="about-page" aria-labelledby="about-title">
			<div className="container">
				<header className="about-hero">
					<div className="about-hero-copy">
						<p className="about-eyebrow">{about.eyebrow}</p>
						<h1 id="about-title">{about.heading}</h1>
						<p className="about-lede">{about.lede}</p>
						<div className="about-links">
							<a className="about-link about-link-primary" href={home}>{about.links.blog}<ArrowRight size={16} aria-hidden="true" /></a>
							<a className="about-link" href="https://github.com/kertin9912" target="_blank" rel="noreferrer"><Code2 size={16} aria-hidden="true" />{about.links.github}</a>
							<a className="about-link" href="mailto:kkertin1214@gmail.com"><Mail size={16} aria-hidden="true" />{about.links.email}</a>
						</div>
					</div>
					<aside className="about-record" aria-label={about.record.label}>
						<p className="about-record-label">{about.record.label}</p>
						<dl className="about-record-grid">
							{RECORD_KEYS.map((key) => (
								<div key={key}>
									<dt>{about.record.stats[key]}</dt>
									<dd>{values[key]}</dd>
								</div>
							))}
						</dl>
						<p className="about-record-note">{fill(about.record.note)}</p>
					</aside>
				</header>

				<section className="about-story" aria-labelledby="about-story-title">
					<div>
						<p className="about-section-label">{about.story.label}</p>
						<h2 id="about-story-title">{about.story.title}</h2>
					</div>
					<div className="about-story-copy">
						{about.story.paragraphs.map((paragraph) => <p key={paragraph}>{fill(paragraph)}</p>)}
					</div>
				</section>

				<section className="about-research" aria-labelledby="about-research-title">
					<header className="about-research-header">
						<div>
							<p className="about-research-eyebrow">{about.research.eyebrow}</p>
							<h2 id="about-research-title">{about.research.title}</h2>
							<p className="about-research-heading">{about.research.heading}</p>
						</div>
						<div className="about-research-context">
							<p className="about-research-description">{fill(about.research.description)}</p>
							<p className="about-toolchain"><span>{about.research.toolchainLabel}</span>{about.research.toolchain}</p>
						</div>
					</header>

					<section className="about-group" aria-labelledby="about-foundation-title">
						<div className="about-group-heading">
							<p className="about-group-label">{about.research.foundationLabel}</p>
							<h3 id="about-foundation-title">{about.research.foundationTitle}</h3>
							<p>{about.research.foundationIntro}</p>
						</div>
						<div className="about-foundation-grid">
							{FOUNDATION_ORDER.map((id) => {
								const item = about.foundation[id];
								const Icon = FOUNDATION_ICONS[id];
								const externalHref = FOUNDATION_HREFS[id];
								const href = externalHref ?? home;
								return (
									<article key={id} className="about-card">
										<div className="about-card-top">
											<span className="about-card-icon"><Icon size={21} aria-hidden="true" /></span>
											<span className={`about-status about-status-${STATUS_TONES[id]}`}>{item.status}</span>
										</div>
										<p className="about-card-kind">{item.kind}</p>
										<h4 className="about-card-title">{item.title}</h4>
										<p className="about-card-description">{fill(item.description)}</p>
										<a className="about-card-link" href={href} {...(externalHref ? { target: '_blank', rel: 'noreferrer' } : {})}>
											{item.linkLabel}
											{externalHref ? <ArrowUpRight size={15} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
										</a>
									</article>
								);
							})}
						</div>
					</section>

					<section className="about-group" aria-labelledby="about-agents-title">
						<div className="about-group-heading">
							<p className="about-group-label">{about.research.agentsLabel}</p>
							<h3 id="about-agents-title">{about.research.agentsTitle}</h3>
							<p>{about.research.agentsIntro}</p>
						</div>
						<div className="about-agents-grid">
							{AGENT_ORDER.map((id) => {
								const item = about.agents[id];
								const Icon = AGENT_ICONS[id];
								return (
									<article key={id} className="about-card about-agent-card">
										<div className="about-card-top">
											<span className="about-card-icon"><Icon size={21} aria-hidden="true" /></span>
											<span className={`about-status about-status-${STATUS_TONES[id]}`}>{item.status}</span>
										</div>
										<p className="about-card-kind">{item.eyebrow}</p>
										<h4 className="about-card-title">{item.title}</h4>
										<p className="about-card-description">{item.description}</p>
										<ul className="about-tags">
											{item.tags.map((tag) => <li key={tag} className="about-tag">{tag}</li>)}
										</ul>
									</article>
								);
							})}
						</div>
					</section>

					<section className="about-group" aria-labelledby="about-skills-title">
						<div className="about-group-heading">
							<p className="about-group-label">{about.research.skillsLabel}</p>
							<h3 id="about-skills-title">{about.research.skillsTitle}</h3>
							<p>{about.research.skillsIntro}</p>
						</div>
						<ol className="about-skills-grid">
							{about.skills.map((skill, index) => (
								<li key={skill.title} className="about-skill">
									<span className="about-skill-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
									<div>
										<h4 className="about-skill-title">{skill.title}</h4>
										<p className="about-skill-description">{skill.description}</p>
									</div>
								</li>
							))}
						</ol>
					</section>
				</section>

				<section className="about-closing" aria-labelledby="about-closing-title">
					<div>
						<p className="about-section-label">{about.closing.eyebrow}</p>
						<h2 id="about-closing-title">{about.closing.title}</h2>
						<p>{about.closing.body}</p>
					</div>
					<a className="about-link about-link-primary" href={home}>{about.closing.link}<ArrowRight size={16} aria-hidden="true" /></a>
				</section>
			</div>
		</main>
	);
}
