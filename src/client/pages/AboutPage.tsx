import RoleTypewriter from '../components/RoleTypewriter';
import { getCopy } from '../lib/i18n';
import type { Locale } from '../lib/locale';
import { routePath } from '../lib/routes';

export default function AboutPage({ locale }: { locale: Locale }) {
	const c = getCopy(locale);
	const about = c.about;
	const home = routePath(locale, 'home');

	return (
		<main id="main" className="about-page" aria-labelledby="about-title">
			<div className="container about-container">
				<header className="scholar-profile">
					<div className="scholar-profile-main">
						<h1 id="about-title" className="about-typewriter-heading">
							<span>{about.headingPrefix}</span>{' '}
							<RoleTypewriter words={about.typewriterWords} label={about.typewriterLabel} />
						</h1>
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
			</div>
		</main>
	);
}
