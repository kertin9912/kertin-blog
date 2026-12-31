import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import FedCommitteeRoster from '../src/client/components/FedCommitteeRoster';
import FedSentimentChart from '../src/client/components/FedSentimentChart';
import FedSignalDetail from '../src/client/components/FedSignalDetail';
import FedTrendMetrics from '../src/client/components/FedTrendMetrics';
import { getCopy } from '../src/client/lib/i18n';
import { LOCALES } from '../src/client/lib/locale';
import FedSentimentPage from '../src/client/pages/FedSentimentPage';
import { FED_FORMER_PARTICIPANTS, type FedPayload, type FedSeriesPoint, type FedSignalView } from '../src/shared/fedSentiment';

const signal: FedSignalView = {
	id: 'sample-cook',
	participantId: 'cook',
	date: '2026-11-20',
	title: 'The U.S. Economy in Global Context',
	originalTitle: 'The U.S. Economy in Global Context',
	venue: 'speech',
	outlet: 'Federal Reserve Board',
	sourceKind: 'official',
	evidence: 'full-text',
	sourceUrl: 'https://www.federalreserve.gov/newsevents/speech/cook20261120a.htm',
	sourceNote: null,
	score: 88,
	confidence: 'high',
	components: { inflation: 92, employment: 58, policyPath: 86 },
	quotes: [
		{
			original: 'I preferred to raise the target range another 1/4 percentage point.',
			translation: '我倾向于再将目标区间上调 25 个基点。',
		},
	],
	analysis: {
		summary: 'Cook argued that inflation is too high and that one quarter-point move is not enough. The reading is strongly hawkish.',
		depth: 'The score is well above 50 because the inflation and policy-path components are both very high. The text gives an explicit preference for a larger increase than the Committee delivered.',
	},
};

const secondSignal: FedSignalView = {
	...signal,
	id: 'sample-williams',
	participantId: 'williams',
	date: '2026-12-18',
	title: 'Squawk Box interview on AI-driven inflation',
	originalTitle: 'Squawk Box interview on AI-driven inflation',
	venue: 'television',
	outlet: 'CNBC · Squawk Box',
	sourceKind: 'media',
	evidence: 'report',
	sourceUrl: 'https://www.cnbc.com/2026/12/18/fed-williams-ai-inflation-interest-rates.html',
	score: 68,
	confidence: 'medium',
	components: { inflation: 82, employment: 50, policyPath: 66 },
	quotes: [{ original: 'AI investment is adding to demand.', translation: null }],
	analysis: {
		summary: 'Williams said AI investment is adding demand-side pressure. The reading is hawkish.',
		depth: 'The score is above 50 because inflation is seen as persistent. The report gives no explicit call for a specific rate move.',
	},
};

const dailySeries: FedSeriesPoint[] = [
	{ date: '2026-11-20', index: 70 },
	{ date: '2026-11-21', index: 70 },
	{ date: '2026-11-22', index: 70 },
	{ date: '2026-12-18', index: 68 },
];

describe('Fed sentiment page and components', () => {
	it('renders the localized hero while the client fetch is loading', () => {
		for (const locale of LOCALES) {
			const c = getCopy(locale).fedSentiment;
			const html = renderToStaticMarkup(<FedSentimentPage locale={locale} />);
			expect(html).toContain('class="fed-page"');
			expect(html).toContain(`<h1 id="fed-title">${c.heroTitle}</h1>`);
			expect(html).toContain(c.loading);
			expect(html).toContain(`href="${locale === 'en' ? '' : `/${locale}`}/about"`);
			expect(html).toContain(c.back);
		}
	});

	it('renders the quote, score drivers, verbatim evidence and source link', () => {
		const html = renderToStaticMarkup(<FedSignalDetail locale="en" signal={signal} />);
		expect(html).toContain('id="fed-read"');
		expect(html).toContain('id="fed-read-title"');
		expect(html).toContain(signal.title);
		expect(html).toContain(signal.quotes[0]!.original);
		expect(html).toContain(signal.analysis.summary);
		expect(html).toContain(signal.analysis.depth);
		expect(html).toContain('width:92%');
		expect(html).toContain(`href="${signal.sourceUrl}"`);
		expect(html).toContain('Full text');
		expect(html).toContain('Confidence: High');
		expect(html).not.toContain('originalTitle');
		const chinese = renderToStaticMarkup(<FedSignalDetail locale="zh" signal={signal} />);
		expect(chinese).toContain(signal.quotes[0]!.translation!);
		expect(chinese).toContain(getCopy('zh').fedSentiment.originalTitle);
		const french = renderToStaticMarkup(<FedSignalDetail locale="fr" signal={{ ...signal, originalTitle: 'Original English title' }} />);
		expect(french).toContain(getCopy('fr').fedSentiment.originalTitle);
		expect(french).toContain('Original English title');
		expect(french).toContain('Gouverneure');
	});

	it('shows the role held at the appearance date, not the current role', () => {
		const historicalPowell: FedSignalView = {
			...signal,
			id: 'sample-powell-2022',
			participantId: 'powell',
			date: '2022-08-26',
			title: 'Speech by Chair Powell on monetary policy and price stability',
			originalTitle: 'Speech by Chair Powell on monetary policy and price stability',
		};
		const html = renderToStaticMarkup(<FedSignalDetail locale="en" signal={historicalPowell} />);
		expect(html).toContain('Board of Governors · Chair');
		expect(html).not.toContain('Board of Governors · Governor');
	});

	it('renders every one of the 19 participants with their 2026 role', () => {
		const html = renderToStaticMarkup(<FedCommitteeRoster locale="en" signals={[signal]} selected="cook" onSelect={() => undefined} />);
		expect(html.match(/class="fed-member"/gu)).toHaveLength(19);
		for (const name of ['Kevin Warsh', 'Philip N. Jefferson', 'Michelle W. Bowman', 'Jerome H. Powell', 'Lorie K. Logan', 'Mary C. Daly', 'Jeffrey R. Schmid']) {
			expect(html).toContain(name);
		}
		expect(html).toContain('2026 voter');
		expect(html).toContain('2026 alternate');
		expect(html).toContain('2026 participant');
		expect(html).toContain('Filter by Lisa D. Cook. Latest score 88 out of 100, 1 reading.');
		const pressed = html.match(/aria-pressed="true"/gu) ?? [];
		expect(pressed).toHaveLength(1);
	});

	it('renders the 18 former and interim participants separately', () => {
		const historicalSignal: FedSignalView = {
			...signal,
			id: 'sample-brainard',
			participantId: 'brainard',
			date: '2023-02-14',
			title: 'Financial conditions and the outlook',
			originalTitle: 'Financial conditions and the outlook',
			score: 66,
			quotes: [{ original: 'Inflation remains too high.', translation: null }],
		};
		const c = getCopy('en').fedSentiment;
		const html = renderToStaticMarkup(
			<FedCommitteeRoster
				locale="en"
				signals={[historicalSignal]}
				selected="brainard"
				onSelect={() => undefined}
				participants={FED_FORMER_PARTICIPANTS}
				title={c.formerTitle}
				subtitle={c.formerSubtitle}
				variant="former"
				showAll={false}
			/>,
		);
		expect(html.match(/class="fed-member"/gu)).toHaveLength(18);
		expect(html).toContain('Also served since 2020');
		expect(html).toContain('Lael Brainard');
		expect(html).toContain('Kathleen O&#x27;Neill');
		expect(html).toContain('Former official');
		expect(html).toContain('id="fed-roster-title-former"');
		expect(html).not.toContain('class="fed-roster-all"');
		expect(html).toContain('Filter by Lael Brainard. Latest score 66 out of 100, 1 reading.');
	});

	it('draws a clean index line without the full scatter and reveals dots only for a focused participant', () => {
		const html = renderToStaticMarkup(
			<FedSentimentChart
				locale="en"
				windowSignals={[signal, secondSignal]}
				visibleSignals={[signal, secondSignal]}
				series={dailySeries}
				showIndex
				activeSignalId={secondSignal.id}
				asOf="2026-12-18"
				range="all"
				onSelect={() => undefined}
			/>,
		);
		expect(html).toContain('class="fed-chart-plot"');
		expect(html).toContain('class="fed-chart-line"');
		expect(html.match(/class="fed-chart-dot /gu)).toBeNull();
		expect(html).toContain('Chair-weighted index');
		expect(html).toContain('Neutral (50)');
		expect(html).toContain('Appearance score');
		expect(html).not.toContain('fed-chart-tip');
		expect(html).toContain('Fed sentiment chart for 2 scored appearances from Nov 20 2026 to Dec 18 2026');
		expect(html).toContain('aria-live="polite"');
		const noIndex = renderToStaticMarkup(
			<FedSentimentChart
				locale="en"
				windowSignals={[signal, secondSignal]}
				visibleSignals={[signal]}
				series={dailySeries}
				showIndex={false}
				activeSignalId={signal.id}
				asOf="2026-12-18"
				range="all"
				onSelect={() => undefined}
			/>,
		);
		expect(noIndex).not.toContain('class="fed-chart-line"');
		expect(noIndex).not.toContain('Chair-weighted index');
		expect(noIndex).toContain('Neutral (50)');
		expect(noIndex).toContain('Appearance score');
		expect(noIndex.match(/class="fed-chart-dot /gu)).toHaveLength(1);
	});

	it('shows a translated point label without relying on color alone', () => {
		const html = renderToStaticMarkup(
			<FedSentimentChart
				locale="zh"
				windowSignals={[signal, secondSignal]}
				visibleSignals={[signal, secondSignal]}
				series={dailySeries}
				showIndex
				activeSignalId={signal.id}
				asOf="2026-12-18"
				range="all"
				onSelect={() => undefined}
			/>,
		);
		expect(html).toContain('强烈偏鹰');
		expect(html).toContain('88/100');
		expect(html).toContain('美联储情绪图表');
	});

	it('labels a multi-year axis with years rather than month and day only', () => {
		const html = renderToStaticMarkup(
			<FedSentimentChart
				locale="en"
				windowSignals={[signal]}
				visibleSignals={[signal]}
				series={[
					{ date: '2020-01-03', index: 40 },
					{ date: '2026-12-18', index: 71.25 },
				]}
				showIndex
				activeSignalId={signal.id}
				asOf="2026-12-18"
				range="all"
				onSelect={() => undefined}
			/>,
		);
		expect(html).toContain('Jan 2020');
		expect(html).toContain('Dec 2026');
		expect(html).toContain('from Jan 3 2020 to Dec 18 2026');
	});

	it('renders the continuous series diagnostics with independent 0–100 values', () => {
		const data = {
			participantCount: 19,
			dispersion: 6.36,
			flow: 72.19,
			changeSinceLastMeeting: -0.48,
			lastMeeting: '2026-12-09',
			nextMeeting: '2027-01-27',
		} as FedPayload;
		const html = renderToStaticMarkup(<FedTrendMetrics locale="en" data={data} />);
		expect(html).toContain('Committee dispersion');
		expect(html).toContain('6.36');
		expect(html).toContain('Recent flow');
		expect(html).toContain('72.19');
		expect(html).toContain('Since last FOMC');
		expect(html).toContain('−0.48');
		expect(html).toContain('Dec 9 2026');
		expect(html).toContain('Next FOMC');
		expect(html).toContain('Jan 27 2027');
		expect(html).toContain('Federal Reserve calendar');
	});
});
