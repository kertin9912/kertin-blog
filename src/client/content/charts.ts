import type { Locale } from '../lib/locale';

type Localized<T> = Record<Locale, T>;

export type Chart = {
	id: string;
	date: string;
	image: string;
	width: number;
	height: number;
	title: Localized<string>;
	description: Localized<string>;
	alt: Localized<string>;
};

export const charts: Chart[] = [
	{
		id: 'qqq-price-events',
		date: '2026-12-28',
		image: '/charts/qqq-price-events-2026-12-28.png',
		width: 2400,
		height: 2314,
		title: {
			en: 'QQQ: Price and the Events That Shaped the Cycle',
			zh: 'QQQ：走势与塑造周期的事件',
			fr: 'QQQ : le cours et les événements qui ont façonné le cycle',
			ja: 'QQQ：価格とサイクルを形づくった出来事',
		},
		description: {
			en: 'QQQ with its 5-day and 200-day moving averages, annotated with the key dates from the March 2020 low through November 2026.',
			zh: 'QQQ 的 5 日与 200 日均线，标注从 2020 年 3 月低点到 2026 年 11 月的关键日期。',
			fr: 'Le QQQ avec ses moyennes mobiles à 5 et 200 jours, annoté des dates clés du point bas de mars 2020 à novembre 2026.',
			ja: 'QQQと5日・200日移動平均線。2020年3月の安値から2026年11月までの主要な日付を注記。',
		},
		alt: {
			en: 'Line chart of QQQ from 2020 to 2026 with 5-day and 200-day moving averages. Annotations mark the Fed’s unlimited QE in March 2020, the October 2022 Nasdaq low, the October 2023 Treasury-yield peak, the April 2025 tariff pause, and Jensen Huang’s return to Nvidia in November 2026.',
			zh: 'QQQ 从 2020 年到 2026 年的折线图，叠加 5 日与 200 日均线，标注 2020 年 3 月美联储无限量 QE、2022 年 10 月纳指低点、2023 年 10 月美债收益率高点、2025 年 4 月关税暂缓和 2026 年 11 月黄仁勋回归英伟达。',
			fr: 'Graphique en courbes du QQQ de 2020 à 2026 avec moyennes mobiles à 5 et 200 jours. Les annotations signalent le QE illimité de la Fed en mars 2020, le point bas du Nasdaq en octobre 2022, le pic des rendements du Trésor en octobre 2023, la pause tarifaire d’avril 2025 et le retour de Jensen Huang chez Nvidia en novembre 2026.',
			ja: '2020年から2026年までのQQQの折れ線グラフ。5日・200日移動平均線を重ね、2020年3月のFRBの無制限QE、2022年10月のナスダック安値、2023年10月の米国債利回りピーク、2025年4月の関税一時停止、2026年11月のジェンスン・フアン氏のNVIDIA復帰を注記。',
		},
	},
	{
		id: 'qqq-return-distribution',
		date: '2026-12-28',
		image: '/charts/qqq-return-distribution-2026-12-28.png',
		width: 2400,
		height: 1811,
		title: {
			en: 'QQQ: A Year-by-Year Map of Daily Returns',
			zh: 'QQQ：逐年的日收益分布图',
			fr: 'QQQ : la carte annuelle des rendements quotidiens',
			ja: 'QQQ：年別に見る日次リターンの分布',
		},
		description: {
			en: 'How QQQ’s daily returns were distributed in each calendar year, from 2008 through 2026 year to date.',
			zh: '按日历年统计的 QQQ 日收益分布，覆盖 2008 年至 2026 年年初至今。',
			fr: 'La distribution des rendements quotidiens du QQQ par année civile, de 2008 au cumul de 2026.',
			ja: '2008年から2026年年初来まで、暦年別のQQQの日次リターン分布。',
		},
		alt: {
			en: 'Heat-map table of QQQ daily-return counts by year, 2008 to 2026 year to date. Bins range from less than −6% on the left to more than +6% on the right; red cells mark losses and green cells mark gains.',
			zh: '按年份排列的 QQQ 日收益次数热力图，覆盖 2008 年至 2026 年年初至今；横向区间从左侧低于 −6% 到右侧高于 +6%，红色代表下跌、绿色代表上涨。',
			fr: 'Tableau en carte de chaleur du nombre de rendements quotidiens du QQQ par année, de 2008 au cumul de 2026. Les classes vont de moins de −6 % à gauche à plus de +6 % à droite ; le rouge marque les pertes, le vert les gains.',
			ja: '2008年から2026年年初来までの年別QQQ日次リターン回数を示すヒートマップ表。左の−6%未満から右の+6%超までの区分で、赤が下落、緑が上昇を表す。',
		},
	},
	{
		id: 'qqq-seasonality',
		date: '2026-12-28',
		image: '/charts/qqq-seasonality-2026-12-28.png',
		width: 2400,
		height: 1258,
		title: {
			en: 'QQQ Seasonality: Every Month Since 2008',
			zh: 'QQQ 季节性：2008 年以来的每个月',
			fr: 'Saisonnalité du QQQ : chaque mois depuis 2008',
			ja: 'QQQの季節性：2008年から毎月のリターン',
		},
		description: {
			en: 'Monthly returns for QQQ from 2008 through 2026, plus the average for each month and the full-year return.',
			zh: 'QQQ 2008 年至 2026 年的逐月收益，附各月平均值与各年全年收益。',
			fr: 'Les rendements mensuels du QQQ de 2008 à 2026, avec la moyenne de chaque mois et le rendement annuel.',
			ja: '2008年から2026年までのQQQの月次リターン。月別平均と年次リターン付き。',
		},
		alt: {
			en: 'Table of QQQ monthly returns by year, 2008 to 2026. Green cells show positive months and red cells show negative months; the final columns show each year’s return and the average month.',
			zh: 'QQQ 2008 年至 2026 年逐月收益表。绿色表示当月上涨，红色表示下跌；最后一列列出各年全年收益，底部为各月平均值。',
			fr: 'Tableau des rendements mensuels du QQQ par année, de 2008 à 2026. Les cellules vertes indiquent les mois positifs, les rouges les mois négatifs ; la dernière colonne donne le rendement annuel et la ligne du bas la moyenne de chaque mois.',
			ja: '2008年から2026年までのQQQの年別月次リターン表。緑はプラス、赤はマイナスの月を表し、右端に年次リターン、最下段に月別平均を示す。',
		},
	},
	{
		id: 'usd-cnh',
		date: '2026-12-28',
		image: '/charts/usd-cnh-2026-12-28.png',
		width: 2400,
		height: 2264,
		title: {
			en: 'USD/CNH: The Offshore Renminbi Cycle',
			zh: '美元兑离岸人民币：离岸人民币周期',
			fr: 'USD/CNH : le cycle du yuan offshore',
			ja: 'USD/CNH：オフショア人民元のサイクル',
		},
		description: {
			en: 'The dollar–offshore renminbi exchange rate from 2016 to 2026. The latest reading is 6.6798.',
			zh: '2016 年至 2026 年的美元兑离岸人民币汇率走势，最新读数 6.6798。',
			fr: 'Le taux de change dollar‑yuan offshore de 2016 à 2026. Dernier niveau : 6,6798.',
			ja: '2016年から2026年までの米ドル／オフショア人民元。直近値は6.6798。',
		},
		alt: {
			en: 'Line chart of USD/CNH from 2016 to 2026, showing the renminbi’s swings against the dollar and a latest reading of 6.6798.',
			zh: '2016 年至 2026 年的美元兑离岸人民币汇率折线图，显示人民币兑美元多次起伏，最新读数 6.6798。',
			fr: 'Graphique en courbes de l’USD/CNH de 2016 à 2026, montrant les fluctuations du yuan face au dollar et un dernier niveau de 6,6798.',
			ja: '2016年から2026年までのUSD/CNHの折れ線グラフ。ドルに対する人民元の変動と、直近値6.6798を示す。',
		},
	},
	{
		id: 'vix-since-2007',
		date: '2026-12-28',
		image: '/charts/vix-since-2007-2026-12-28.png',
		width: 2400,
		height: 2264,
		title: {
			en: 'VIX Since 2007: Every Shock on One Chart',
			zh: 'VIX 2007 年以来：历次冲击，一张图',
			fr: 'VIX depuis 2007 : tous les chocs sur un seul graphique',
			ja: '2007年以降のVIX：主要なショックをひとつのチャートに',
		},
		description: {
			en: 'The VIX from 2007 to 2026 with its crisis peaks annotated, from the global financial crisis through the 2026 AI confidence crisis. The latest reading is 14.82.',
			zh: '2007 年至 2026 年的 VIX 走势及历次危机峰值标注，从全球金融危机到 2026 年的 AI 信心危机。最新读数 14.82。',
			fr: 'Le VIX de 2007 à 2026, avec ses pics de crise annotés, de la crise financière mondiale à la crise de confiance dans l’IA en 2026. Dernier niveau : 14,82.',
			ja: '2007年から2026年までのVIXと危機時のピークの注記。世界金融危機から2026年のAI信頼危機まで。直近値は14.82。',
		},
		alt: {
			en: 'Line chart of the VIX from 2007 to 2026 with callouts for the 2008 financial crisis, the 2020 COVID-19 shock and other volatility spikes, including the 2026 AI confidence crisis. The latest reading is 14.82.',
			zh: '2007 年至 2026 年的 VIX 折线图，标注 2008 年金融危机、2020 年新冠冲击等波动率峰值，以及 2026 年的 AI 信心危机。最新读数 14.82。',
			fr: 'Graphique en courbes du VIX de 2007 à 2026, avec des repères pour la crise financière de 2008, le choc du COVID-19 en 2020 et d’autres pics de volatilité, dont la crise de confiance dans l’IA en 2026. Dernier niveau : 14,82.',
			ja: '2007年から2026年までのVIXの折れ線グラフ。2008年の金融危機、2020年の新型コロナショック、その他のボラティリティ急騰、2026年のAI信頼危機を注記。直近値は14.82。',
		},
	},
];

const latestDate = charts.reduce((latest, chart) => (chart.date > latest ? chart.date : latest), '');

export const latestCharts = charts
	.filter((chart) => chart.date === latestDate)
	.sort((left, right) => left.id.localeCompare(right.id));
