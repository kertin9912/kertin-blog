import { ArrowUpRight, Download } from 'lucide-react';
import RoleTypewriter from '../components/RoleTypewriter';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

const AGENT_ORDER = ['earnings', 'fed'] as const;
const PROJECTS = [
	{ id: 'signal13f', href: 'https://portfolio-of-superinvestors.kkertin1214.workers.dev/' },
	{ id: 'zeact', href: 'https://jiupeidun.github.io/Zeact/#demos' },
] as const;
const INDICATOR_HREF = '/indicators/kertin-ma-v2.0-statistical-corridor.pine';
const INDICATOR_DOWNLOAD = 'KERTIN MA v2.0 - Statistical Corridor.pine';

export default function AboutPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const about = c.about;
	const home = routePath(locale, 'home');

	return (
		<main id="main" className="about-page" aria-labelledby="about-title">
			<div className="container about-container">
				<header className="about-header">
					<h1 id="about-title" className="about-typewriter-heading">
						<span>{about.headingPrefix}</span>{' '}
						<RoleTypewriter words={about.typewriterWords} label={about.typewriterLabel} />
					</h1>
					<div className="scholar-profile">
						<div className="scholar-profile-main">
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
					</div>
				</header>

				<div className="about-work">
					<section className="about-section" aria-labelledby="about-projects-title">
						<div className="about-section-heading">
							<h2 id="about-projects-title">{about.projectsLabel}</h2>
							<p>{about.projectsIntro}</p>
						</div>
						<div className="about-project-grid">
							{PROJECTS.map((project) => {
								const copy = about.projects[project.id];
								return (
									<article key={project.id} className="about-project">
										<p className="about-project-meta">{copy.meta}</p>
										<h3 className="about-project-title">
											<a href={project.href} target="_blank" rel="noreferrer">
												{copy.title}
												<ArrowUpRight size={18} aria-hidden="true" />
											</a>
										</h3>
										<p className="about-project-description">{copy.description}</p>
									</article>
								);
							})}
						</div>
					</section>

					<section className="about-section" aria-labelledby="about-agents-title">
						<div className="about-section-heading">
							<h2 id="about-agents-title">{about.agentsLabel}</h2>
							<p>{about.agentsIntro}</p>
						</div>
						<ol className="about-agent-list">
							{AGENT_ORDER.map((id) => {
								const agent = about.agents[id];
								const href = id === 'fed' ? routePath(locale, 'fed-sentiment') : null;
								return (
									<li key={id} className="about-agent">
										<div className="about-entry-head">
											<span className="about-entry-kicker">{agent.eyebrow}</span>
											<span className={`about-status${href ? ' is-live' : ''}`}>{agent.status}</span>
										</div>
										<h3 className="about-entry-title">
											{href ? (
												<a href={href}>
													{agent.title}
													<ArrowUpRight size={18} aria-hidden="true" />
												</a>
											) : agent.title}
										</h3>
										<p className="about-entry-description">{agent.description}</p>
										<p className="about-entry-tags">{agent.tags.join(' · ')}</p>
									</li>
								);
							})}
						</ol>
					</section>

					<section className="about-section" aria-labelledby="about-skills-title">
						<div className="about-section-heading">
							<h2 id="about-skills-title">{about.skillsLabel}</h2>
							<p>{about.skillsIntro}</p>
						</div>
						<ol className="about-skill-list">
							{about.skills.map((skill) => (
								<li key={skill.title} className="about-skill">
									<div className="about-skill-title-row">
										<h3 className="about-skill-title">{skill.title}</h3>
										<a className="about-skill-download" href={`/skills/${skill.title}.zip`} download={`${skill.title}.zip`}>
											<Download size={13} aria-hidden="true" />
											{about.downloadSkill}
										</a>
									</div>
									<p className="about-skill-description">{skill.description}</p>
								</li>
							))}
						</ol>
						<div className="about-skills-footer">
							<a className="about-skill-bundle" href="/skills/kertin-skills.zip" download="kertin-skills.zip">
								<Download size={14} aria-hidden="true" />
								{about.downloadAll}
							</a>
							<a className="about-skill-guide" href="https://github.com/kertin9912/kertin-blog/blob/main/skills/INSTALL.md" target="_blank" rel="noreferrer">
								{about.skillsReadme}
							</a>
						</div>
						<details className="about-skill-install">
							<summary>{about.skillsInstallLabel}</summary>
							<p>{about.skillsInstallIntro}</p>
							<ul>
								<li><code>Claude Code</code>: <code>~/.claude/skills/</code> · <code>.claude/skills/</code></li>
								<li><code>Codex</code>: <code>~/.agents/skills/</code> · <code>.agents/skills/</code></li>
								<li><code>DeepSeek Harness</code>: <code>$DSH_HOME/skills/</code> · <code>.dsh/skills/</code></li>
							</ul>
							<p>{about.skillsInstallNote}</p>
						</details>
					</section>

					<section className="about-section" aria-labelledby="about-indicators-title">
						<div className="about-section-heading">
							<h2 id="about-indicators-title">{about.indicatorsLabel}</h2>
							<p>{about.indicatorsIntro}</p>
						</div>
						<ol className="about-indicator-list">
							<li className="about-indicator">
								<div className="about-indicator-title-row">
									<h3 className="about-indicator-title">{about.indicator.title}</h3>
									<p className="about-indicator-meta">{about.indicator.meta.join(' · ')}</p>
									<a className="about-indicator-download" href={INDICATOR_HREF} download={INDICATOR_DOWNLOAD}>
										<Download size={13} aria-hidden="true" />
										{about.downloadIndicator}
									</a>
								</div>
								<p className="about-indicator-description">{about.indicator.description}</p>
							</li>
						</ol>
					</section>
				</div>
			</div>
		</main>
	);
}
