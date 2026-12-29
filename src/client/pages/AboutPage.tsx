import { ArrowUpRight } from 'lucide-react';
import RoleTypewriter from '../components/RoleTypewriter';
import { essays } from '../content/catalog';
import { formatListDate } from '../lib/format';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

const FOUNDATION_ORDER = ['blog', 'rewind', 'rivo'] as const;
const AGENT_ORDER = ['earnings', 'fed'] as const;
const FOUNDATION_HREFS = {
	blog: null,
	rewind: 'https://kertin9912.github.io/rewind',
	rivo: 'https://github.com/Jiupeidun/Rivo',
} as const;
const STATUS_TONES = { blog: 'live', rewind: 'neutral', rivo: 'neutral', earnings: 'next', fed: 'next' } as const;
const SELECTED_ESSAYS = [
	'ai-milestones-2026',
	'trump-2-0',
	'hormuz-strait-oil-shock-and-2027-surplus',
	'powell-and-warsh-two-fed-chairs',
	'nvda-q2-fy2027-results',
	'equity-valuation',
];

export default function AboutPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const about = c.about;
	const verdicts = essays.reduce((counts, essay) => {
		if (essay.verdict === 'wrong') counts.wrong += 1;
		if (essay.verdict === 'correct') counts.correct += 1;
		return counts;
	}, { wrong: 0, correct: 0 });
	const values = { essays: essays.length, charts: 16, wrong: verdicts.wrong, correct: verdicts.correct };
	type Token = keyof typeof values;
	const fill = (text: string) => (Object.keys(values) as Token[]).reduce(
		(result, token) => result.split(`{${token}}`).join(String(values[token])),
		text,
	);
	const home = routePath(locale, 'home');
	const selectedEssays = essays
		.filter((essay) => SELECTED_ESSAYS.includes(essay.slug))
		.sort((left, right) => right.date.localeCompare(left.date));

	return (
		<main id="main" className="about-page" aria-labelledby="about-title">
			<div className="container about-container">
				<header className="scholar-profile">
					<div className="scholar-profile-main">
						<h1 id="about-title">{about.heading}</h1>
						<RoleTypewriter words={about.roles} label={about.typewriterLabel} />
						<p className="scholar-summary">{about.lede}</p>
						<p className="scholar-contact-links">
							<a href={home}>{about.links.blog}</a>
							<span aria-hidden="true">·</span>
							<a href="https://github.com/kertin9912" target="_blank" rel="noreferrer">{about.links.github}</a>
							<span aria-hidden="true">·</span>
							<a href="mailto:kkertin1214@gmail.com">{about.links.email}</a>
						</p>
					</div>
					<aside className="scholar-interests" aria-labelledby="scholar-interests-title">
						<h2 id="scholar-interests-title">{about.interests.label}</h2>
						<p>{about.interests.items.join(' · ')}</p>
					</aside>
				</header>

				<section className="scholar-section" aria-labelledby="scholar-profile-title">
					<h2 id="scholar-profile-title" className="scholar-section-title">{about.story.label}</h2>
					<div className="scholar-prose">
						{about.story.paragraphs.map((paragraph) => <p key={paragraph}>{fill(paragraph)}</p>)}
					</div>
				</section>

				<section className="scholar-section" aria-labelledby="about-research-title">
					<div className="scholar-project-head">
						<p className="scholar-kicker">{about.research.eyebrow}</p>
						<h2 id="about-research-title" className="scholar-project-title">{about.research.title}</h2>
						<p className="scholar-project-subtitle">{about.research.heading}</p>
					</div>
					<p className="scholar-project-description">{fill(about.research.description)}</p>
					<p className="scholar-toolchain"><span>{about.research.toolchainLabel}</span>{about.research.toolchain}</p>

					<section className="scholar-group" aria-labelledby="scholar-foundation-title">
						<div className="scholar-group-heading">
							<h3 id="scholar-foundation-title">{about.research.foundationLabel}</h3>
							<p>{about.research.foundationIntro}</p>
						</div>
						<ol className="scholar-entries">
							{FOUNDATION_ORDER.map((id, index) => {
								const item = about.foundation[id];
								const externalHref = FOUNDATION_HREFS[id];
								const href = externalHref ?? home;
								return (
									<li key={id} className="scholar-entry">
										<span className="scholar-entry-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
										<div className="scholar-entry-body">
											<div className="scholar-entry-heading">
												<h4 className="scholar-entry-title">
													<a href={href} {...(externalHref ? { target: '_blank', rel: 'noreferrer' } : {})}>
														{item.title}
														{externalHref ? <ArrowUpRight size={13} aria-hidden="true" /> : null}
													</a>
												</h4>
												<span className={`scholar-status scholar-status-${STATUS_TONES[id]}`}>{item.status}</span>
											</div>
											<p className="scholar-entry-meta">{item.kind}</p>
											<p className="scholar-entry-description">{fill(item.description)}</p>
										</div>
									</li>
								);
							})}
						</ol>
					</section>

					<section className="scholar-group" aria-labelledby="scholar-agents-title">
						<div className="scholar-group-heading">
							<h3 id="scholar-agents-title">{about.research.agentsLabel}</h3>
							<p>{about.research.agentsIntro}</p>
						</div>
						<ol className="scholar-entries">
							{AGENT_ORDER.map((id, index) => {
								const item = about.agents[id];
								return (
									<li key={id} className="scholar-entry">
										<span className="scholar-entry-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
										<div className="scholar-entry-body">
											<div className="scholar-entry-heading">
												<h4 className="scholar-entry-title">{item.title}</h4>
												<span className={`scholar-status scholar-status-${STATUS_TONES[id]}`}>{item.status}</span>
											</div>
											<p className="scholar-entry-meta">{item.eyebrow}</p>
											<p className="scholar-entry-description">{item.description}</p>
											<p className="scholar-tags">{item.tags.join(' · ')}</p>
										</div>
									</li>
								);
							})}
						</ol>
					</section>

					<section className="scholar-group" aria-labelledby="scholar-skills-title">
						<div className="scholar-group-heading">
							<h3 id="scholar-skills-title">{about.research.skillsLabel}</h3>
							<p>{about.research.skillsIntro}</p>
						</div>
						<ol className="scholar-skills">
							{about.skills.map((skill, index) => (
								<li key={skill.title} className="scholar-skill">
									<span className="scholar-entry-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
									<div>
										<h4 className="scholar-skill-title">{skill.title}</h4>
										<p className="scholar-skill-description">{skill.description}</p>
									</div>
								</li>
							))}
						</ol>
					</section>
				</section>

				<section className="scholar-section" aria-labelledby="scholar-writing-title">
					<div className="scholar-writing-heading">
						<div>
							<p className="scholar-kicker">{about.writing.label}</p>
							<h2 id="scholar-writing-title" className="scholar-section-title">{about.writing.title}</h2>
						</div>
						<a className="scholar-all-link" href={home}>{fill(about.writing.all)}</a>
					</div>
					<ol className="scholar-papers">
						{selectedEssays.map((essay, index) => (
							<li key={essay.slug} className="scholar-paper">
								<span className="scholar-entry-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
								<div>
									<h3 className="scholar-paper-title"><a href={routePath(locale, 'essay', essay.slug)}>{essay.title[locale]}</a></h3>
									<p className="scholar-paper-meta">{formatListDate(essay.date, locale)} · {c.archive.tags[essay.topics[0]]}</p>
								</div>
							</li>
						))}
					</ol>
				</section>
			</div>
		</main>
	);
}
