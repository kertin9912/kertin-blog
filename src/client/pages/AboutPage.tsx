import RoleTypewriter from '../components/RoleTypewriter';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

const AGENT_ORDER = ['earnings', 'fed'] as const;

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
					<section className="about-section" aria-labelledby="about-agents-title">
						<div className="about-section-heading">
							<h2 id="about-agents-title">{about.agentsLabel}</h2>
							<p>{about.agentsIntro}</p>
						</div>
						<ol className="about-agent-list">
							{AGENT_ORDER.map((id) => {
								const agent = about.agents[id];
								return (
									<li key={id} className="about-agent">
										<div className="about-entry-head">
											<span className="about-entry-kicker">{agent.eyebrow}</span>
											<span className="about-status">{agent.status}</span>
										</div>
										<h3 className="about-entry-title">{agent.title}</h3>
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
									<h3 className="about-skill-title">{skill.title}</h3>
									<p className="about-skill-description">{skill.description}</p>
								</li>
							))}
						</ol>
					</section>
				</div>
			</div>
		</main>
	);
}
