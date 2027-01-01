import { describe, expect, it } from 'vitest';
import { copy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';

describe('multilingual interface copy', () => {
	it('has the same structure and language labels in all three languages', () => {
		for (const locale of LOCALES) {
			expect(Object.keys(copy[locale])).toEqual(Object.keys(copy.en));
			expect(Object.keys(copy[locale].archive)).toEqual(Object.keys(copy.en.archive));
			expect(Object.keys(copy[locale].article)).toEqual(Object.keys(copy.en.article));
			expect(Object.keys(copy[locale].article.verdict)).toEqual(['wrong', 'correct']);
			expect(Object.keys(copy[locale].agentFriendly)).toEqual(['title', 'body']);
			expect(Object.keys(copy[locale].navigation).sort()).toEqual(['about', 'blog', 'charts', 'label', 'markets']);
			expect(Object.keys(copy[locale].about)).toEqual(Object.keys(copy.en.about));
			expect(copy[locale].about.typewriterWords[0]).toBe('Kertin');
			expect(copy[locale].about.typewriterWords).toHaveLength(4);
			expect(Object.keys(copy[locale].about.agents)).toEqual(['earnings', 'fed']);
			expect(Object.keys(copy[locale].about.projects)).toEqual(['signal13f', 'zeact']);
			expect(copy[locale].about.projects.signal13f.title).toBe('Signal13F');
			expect(copy[locale].about.projects.zeact.title).toBe('Zeact');
			expect(copy[locale].about.projects.signal13f.description.length).toBeGreaterThan(30);
			expect(copy[locale].about.projects.zeact.description.length).toBeGreaterThan(30);
			expect(copy[locale].about.agents.earnings.title).toBe('Earnings Flash Agent');
			expect(copy[locale].about.agents.fed.title).toBe('Fed Sentiment Agent');
			expect(Object.keys(copy[locale].fedSentiment)).toEqual(Object.keys(copy.en.fedSentiment));
			expect(Object.keys(copy[locale].fedSentiment.bands)).toEqual(['strong-dovish', 'dovish', 'neutral', 'hawkish', 'strong-hawkish']);
			expect(Object.keys(copy[locale].fedSentiment.dimensionLabels)).toEqual(['inflation', 'employment', 'policyPath']);
			expect(Object.keys(copy[locale].fedSentiment.ranges)).toEqual(['all', '90d', '30d']);
			expect(Object.keys(copy[locale].fedSentiment.voting)).toEqual(['voter', 'alternate', 'participant', 'former']);
			expect(Object.keys(copy[locale].fedSentiment.roles)).toHaveLength(6);
			for (const role of Object.values(copy[locale].fedSentiment.roles)) expect(Object.keys(role).sort()).toEqual(['f', 'm']);
			expect(Object.keys(copy[locale].fedSentiment.institutions)).toHaveLength(13);
			expect(Object.keys(copy[locale].fedSentiment.venue)).toEqual(['speech', 'press-conference', 'fomc-statement', 'testimony', 'television', 'podcast', 'panel', 'message', 'written-post']);
			expect(Object.keys(copy[locale].fedSentiment.evidenceTypes)).toEqual(['full-text', 'report']);
			expect(Object.keys(copy[locale].fedSentiment.confidenceLevels)).toEqual(['high', 'medium', 'low']);
			expect(copy[locale].fedSentiment.methodCards).toHaveLength(5);
			expect(copy[locale].fedSentiment.chartSubtitleParticipant).toContain('{name}');
			expect(copy[locale].fedSentiment.chartHint.length).toBeGreaterThan(20);
			expect(copy[locale].fedSentiment.legendNeutral.length).toBeGreaterThan(2);
			expect(Object.keys(copy[locale].fedSentiment.metrics)).toEqual([
				'dispersion', 'dispersionSub', 'flow', 'flowSub', 'sinceLastMeeting', 'sinceLastMeetingSub',
				'nextMeeting', 'nextMeetingSub', 'calendarLink',
			]);
			expect(copy[locale].about.skills.map((skill) => skill.title)).toEqual(copy.en.about.skills.map((skill) => skill.title));
			if (locale !== 'en') expect(copy[locale].about.typewriterWords).not.toEqual(copy.en.about.typewriterWords);
			expect(Object.keys(copy[locale].archive.tags).sort()).toEqual(['ai', 'fed', 'investment', 'oil', 'trump', 'valuation']);
			expect(Object.keys(copy[locale].markets)).toEqual(['title', 'description', 'navLabel', 'tabs', 'macro', 'majorCompanies']);
			expect(Object.keys(copy[locale].markets.tabs)).toEqual(['overview', 'macro', 'majorCompanies']);
			expect(Object.keys(copy[locale].markets.macro)).toEqual(['title', 'description']);
			expect(Object.keys(copy[locale].markets.majorCompanies)).toEqual(['title', 'description']);
			expect(copy[locale].markets.tabs.macro).toBe(copy[locale].markets.macro.title);
			expect(copy[locale].markets.tabs.majorCompanies).toBe(copy[locale].markets.majorCompanies.title);
			expect(JSON.stringify(copy[locale])).not.toMatch(/strategy b/iu);
			expect(Object.keys(copy[locale].majorCompanies)).toEqual(Object.keys(copy.en.majorCompanies));
			expect(Object.keys(copy[locale].marketPulse)).toEqual(['sessions', 'events']);
			expect(Object.keys(copy[locale].marketPulse.sessions)).toEqual(Object.keys(copy.en.marketPulse.sessions));
			expect(Object.keys(copy[locale].marketPulse.events)).toEqual(Object.keys(copy.en.marketPulse.events));
			expect(Object.keys(copy[locale].marketPulse.sessions.status)).toEqual(['open', 'closed', 'break']);
			expect(Object.keys(copy[locale].marketPulse.sessions.actions)).toEqual(['opens', 'closes', 'reopens']);
			expect(Object.keys(copy[locale].marketPulse.sessions.notes)).toEqual(Object.keys(copy.en.marketPulse.sessions.notes));
			expect(Object.keys(copy[locale].marketPulse.events.units)).toEqual(['days', 'hours', 'minutes', 'seconds']);
			expect(Object.keys(copy[locale].marketPulse.events.unitNames)).toEqual(['days', 'hours', 'minutes', 'seconds']);
			for (const forms of Object.values(copy[locale].marketPulse.events.unitNames)) {
				expect(Object.keys(forms)).toEqual(['one', 'other']);
			}
			expect(Object.keys(copy[locale].marketPulse.events.categories).sort()).toEqual(['central-bank', 'earnings', 'employment', 'fed', 'inflation', 'product']);
			expect(copy[locale].marketPulse.events.eyebrow).toBe('MARKET COUNTDOWN');
			expect(copy[locale].marketPulse.sessions.eyebrow).toBe('MARKET SESSIONS');
			expect(Object.keys(copy[locale].market)).toEqual(Object.keys(copy.en.market));
			expect(Object.keys(copy[locale].market.ranges)).toEqual(['1M', '6M', 'YTD', '1Y', '5Y']);
			expect(Object.keys(copy[locale].macro)).toEqual(Object.keys(copy.en.macro));
			expect(Object.keys(copy[locale].macro.inflation)).toEqual(Object.keys(copy.en.macro.inflation));
			expect(Object.keys(copy[locale].macro.inflation.modes)).toEqual(['year', 'month', 'quarter']);
			expect(Object.keys(copy[locale].macro.inflation.measures)).toEqual(['cpi', 'coreCpi', 'pce', 'corePce']);
			expect(Object.keys(copy[locale].macro.gdpnow)).toEqual(Object.keys(copy.en.macro.gdpnow));
			expect(Object.keys(copy[locale].recovery)).toEqual(['title', 'body', 'reload']);
			expect(Object.keys(copy[locale].language).sort()).toEqual(['en', 'fr', 'label', 'zh']);
			expect(copy[locale].disclosure.trim().length).toBeGreaterThan(30);
		}
	});

	it('uses the agreed brand name in every language', () => {
		for (const locale of LOCALES) expect(copy[locale].brand).toBe("Kertin's blog");
	});
});
