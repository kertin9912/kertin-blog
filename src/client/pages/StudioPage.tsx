import { ArrowLeft, ArrowUpRight, LogOut, Plus, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import ArticleMarkdown from '../components/ArticleMarkdown';
import ThemeToggle from '../components/ThemeToggle';
import { ESSAY_TOPICS, type EssayTopic, type EssayVerdict } from '../content/schema';
import type { Locale } from '../lib/locale';
import {
	createStudioArticle,
	getStudioArticle,
	hasStudioSession,
	listStudioArticles,
	StudioRequestError,
	studioLogin,
	studioLogout,
	updateStudioArticle,
	type StudioAdminArticle,
	type StudioAdminSummary,
	type StudioArticleWrite,
} from '../lib/studioClient';

type View = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; slug: string };
type PreviewTab = 'zh' | 'en' | 'fr';
type FormState = {
	slug: string;
	date: string;
	title: string;
	summary: string;
	tags: string;
	content: string;
	topics: EssayTopic[];
	verdict: '' | EssayVerdict;
};

const TOPIC_LABELS: Record<EssayTopic, string> = {
	investment: '投资',
	ai: 'AI',
	trump: 'Trump',
	valuation: '估值',
	oil: '原油',
	fed: '美联储',
};
const VERDICT_LABELS: Record<'' | EssayVerdict, string> = {
	'': '不设置',
	correct: '后来被证实正确',
	wrong: '后来被证实错误',
};
const PREVIEW_TABS: Array<{ id: PreviewTab; label: string }> = [
	{ id: 'zh', label: '中文' },
	{ id: 'en', label: 'English' },
	{ id: 'fr', label: 'Français' },
];

function today() {
	return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function emptyForm(): FormState {
	return { slug: '', date: today(), title: '', summary: '', tags: '', content: '', topics: ['investment'], verdict: '' };
}

function formFromArticle(article: StudioAdminArticle): FormState {
	return {
		slug: article.slug,
		date: article.date,
		title: article.source.title,
		summary: article.source.summary,
		tags: article.source.tags.join(', '),
		content: article.source.content,
		topics: article.topics,
		verdict: article.verdict ?? '',
	};
}

function parseTags(value: string) {
	return [...new Set(value.split(/[,，\n]/u).map((tag) => tag.trim()).filter(Boolean))];
}

function formatUpdated(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return '';
	return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

export default function StudioPage({ locale }: { locale: Locale }) {
	const initialParams = useMemo(() => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search), []);
	const initialSlug = initialParams.get('slug');
	const [session, setSession] = useState<'checking' | 'login' | 'authenticated'>('checking');
	const [view, setView] = useState<View>(() => initialSlug ? { kind: 'edit', slug: initialSlug } : initialParams.get('new') === '1' ? { kind: 'new' } : { kind: 'list' });
	const [articles, setArticles] = useState<StudioAdminSummary[]>([]);
	const [listLoading, setListLoading] = useState(false);
	const [listError, setListError] = useState('');
	const [listVersion, setListVersion] = useState(0);
	const [filter, setFilter] = useState('');
	const [article, setArticle] = useState<StudioAdminArticle | null>(null);
	const [articleLoading, setArticleLoading] = useState(false);
	const [articleError, setArticleError] = useState('');
	const [form, setForm] = useState<FormState>(emptyForm);
	const [formReady, setFormReady] = useState(false);
	const [previewTab, setPreviewTab] = useState<PreviewTab>('zh');
	const [saveBusy, setSaveBusy] = useState(false);
	const [saveError, setSaveError] = useState('');
	const [saveMessage, setSaveMessage] = useState('');
	const [loginCode, setLoginCode] = useState('');
	const [loginBusy, setLoginBusy] = useState(false);
	const [loginError, setLoginError] = useState('');
	const slugInputRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		let active = true;
		hasStudioSession()
			.then((authenticated) => { if (active) setSession(authenticated ? 'authenticated' : 'login'); })
			.catch(() => { if (active) { setLoginError('无法检查登录状态，请刷新页面重试。'); setSession('login'); } });
		return () => { active = false; };
	}, []);

	useEffect(() => {
		if (session !== 'authenticated') return;
		let active = true;
		setListLoading(true);
		setListError('');
		listStudioArticles()
			.then((items) => { if (active) setArticles(items); })
			.catch((error) => {
				if (!active) return;
				if (error instanceof StudioRequestError && error.status === 401) {
					setSession('login');
					setLoginError('登录已过期，请重新输入验证码。');
				} else setListError(error instanceof Error ? error.message : '文章列表加载失败。');
			})
			.finally(() => { if (active) setListLoading(false); });
		return () => { active = false; };
	}, [session, listVersion]);

	const articleSlug = view.kind === 'edit' ? view.slug : '';
	useEffect(() => {
		if (session !== 'authenticated' || view.kind === 'list') return;
		setSaveError('');
		if (view.kind === 'new') {
			setArticle(null);
			setArticleError('');
			setForm(emptyForm());
			setFormReady(true);
			setPreviewTab('zh');
			return;
		}
		let active = true;
		setArticle(null);
		setArticleError('');
		setArticleLoading(true);
		setFormReady(false);
		getStudioArticle(view.slug)
			.then((loaded) => {
				if (!active) return;
				setArticle(loaded);
				setForm(formFromArticle(loaded));
				setFormReady(true);
				setPreviewTab('zh');
			})
			.catch((error) => {
				if (!active) return;
				if (error instanceof StudioRequestError && error.status === 401) {
					setSession('login');
					setLoginError('登录已过期，请重新输入验证码。');
				} else setArticleError(error instanceof Error ? error.message : '文章加载失败。');
			})
			.finally(() => { if (active) setArticleLoading(false); });
		return () => { active = false; };
	}, [session, view.kind, articleSlug]);

	function goToList() {
		window.history.replaceState(null, '', '/studio');
		setSaveMessage('');
		setView({ kind: 'list' });
	}

	function openArticle(slug: string) {
		window.history.replaceState(null, '', `/studio?slug=${encodeURIComponent(slug)}`);
		setSaveMessage('');
		setView({ kind: 'edit', slug });
	}

	function startNewArticle() {
		window.history.replaceState(null, '', '/studio?new=1');
		setSaveMessage('');
		setView({ kind: 'new' });
		setTimeout(() => slugInputRef.current?.focus(), 50);
	}

	async function submitLogin(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (loginBusy) return;
		const code = loginCode.replace(/\D/gu, '');
		if (code.length !== 6) {
			setLoginError('请输入 6 位验证码。');
			return;
		}
		setLoginBusy(true);
		setLoginError('');
		try {
			await studioLogin(code);
			setLoginCode('');
			setSession('authenticated');
		} catch (error) {
			setLoginError(error instanceof Error ? error.message : '登录失败，请重试。');
		} finally {
			setLoginBusy(false);
		}
	}

	async function logout() {
		try {
			await studioLogout();
		} catch {
			// The cookie is cleared client-side by the local state fallback.
		}
		setSession('login');
		setArticles([]);
		setArticle(null);
		setForm(emptyForm());
		setFormReady(false);
		setLoginError('');
		goToList();
	}

	function updateForm(patch: Partial<FormState>) {
		setForm((previous) => ({ ...previous, ...patch }));
		setSaveMessage('');
	}

	function toggleTopic(topic: EssayTopic) {
		setForm((previous) => {
			if (previous.topics.includes(topic)) {
				if (previous.topics.length === 1) return previous;
				return { ...previous, topics: previous.topics.filter((item) => item !== topic) };
			}
			return { ...previous, topics: [...previous.topics, topic] };
		});
		setSaveMessage('');
	}

	async function saveArticle(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (saveBusy || !formReady) return;
		setSaveBusy(true);
		setSaveError('');
		setSaveMessage('');
		const payload: StudioArticleWrite = {
			title: form.title,
			summary: form.summary,
			tags: parseTags(form.tags),
			content: form.content,
			date: form.date,
			topics: form.topics,
			...(form.verdict ? { verdict: form.verdict } : {}),
			...(view.kind === 'new' ? { slug: form.slug.trim().toLowerCase() } : {}),
		};
		const editingSlug = view.kind === 'edit' ? view.slug : null;
		try {
			const saved = editingSlug === null
				? await createStudioArticle(payload)
				: await updateStudioArticle(editingSlug, payload);
			setArticle(saved);
			setForm(formFromArticle(saved));
			setFormReady(true);
			setListVersion((value) => value + 1);
			setSaveMessage('已保存并发布，English 和 Français 已同步。');
			if (editingSlug === null) {
				window.history.replaceState(null, '', `/studio?slug=${encodeURIComponent(saved.slug)}`);
				setView({ kind: 'edit', slug: saved.slug });
				setPreviewTab('zh');
			}
		} catch (error) {
			if (error instanceof StudioRequestError && error.status === 401) {
				setSession('login');
				setLoginError('登录已过期，请重新输入验证码。');
			} else setSaveError(error instanceof Error ? error.message : '保存失败，请稍后重试。');
		} finally {
			setSaveBusy(false);
		}
	}

	const filteredArticles = useMemo(() => {
		const keyword = filter.trim().toLowerCase();
		if (!keyword) return articles;
		return articles.filter((item) => `${item.title} ${item.slug} ${item.date}`.toLowerCase().includes(keyword));
	}, [articles, filter]);

	if (session === 'checking') {
		return <main id="main" className="studio-page"><div className="studio-loading">正在打开写作台…</div></main>;
	}

	if (session === 'login') {
		return (
			<main id="main" className="studio-page studio-auth-page">
				<div className="studio-topbar">
					<a className="studio-brand" href="/"><span>Kertin</span> Studio</a>
					<div className="studio-topbar-actions"><a href="/">返回博客</a><ThemeToggle locale={locale} /></div>
				</div>
				<section className="studio-login-card" aria-labelledby="studio-login-title">
					<p className="studio-kicker">PRIVATE WRITING DESK</p>
					<h1 id="studio-login-title">写作台</h1>
					<p className="studio-login-intro">使用验证器 App 中当前的 6 位验证码登录。这里与 Aside 使用同一个验证器。</p>
					<form onSubmit={(event) => void submitLogin(event)} className="studio-login-form">
						<label htmlFor="studio-code">验证码</label>
						<input
							id="studio-code"
							name="code"
							value={loginCode}
							onChange={(event) => { setLoginCode(event.target.value.replace(/\D/gu, '').slice(0, 6)); setLoginError(''); }}
							inputMode="numeric"
							autoComplete="one-time-code"
							placeholder="000000"
							maxLength={6}
							autoFocus
						/>
						<button type="submit" className="studio-primary-button" disabled={loginBusy}>{loginBusy ? '正在验证…' : '进入写作台'}</button>
						{loginError ? <p className="studio-form-error" role="alert">{loginError}</p> : null}
					</form>
				</section>
			</main>
		);
	}

	if (view.kind === 'list') {
		return (
			<main id="main" className="studio-page">
				<div className="studio-topbar">
					<a className="studio-brand" href="/studio"><span>Kertin</span> Studio</a>
					<div className="studio-topbar-actions">
						<a href="/">查看博客 <ArrowUpRight size={14} aria-hidden="true" /></a>
						<ThemeToggle locale={locale} />
						<button type="button" className="studio-text-button" onClick={() => void logout()}><LogOut size={15} aria-hidden="true" />退出</button>
					</div>
				</div>
				<div className="studio-container">
					<header className="studio-list-header">
						<div>
							<p className="studio-kicker">WRITING DESK</p>
							<h1>写作台</h1>
							<p>中文是唯一权威稿。保存时会把中文稿发送给 DeepSeek，自动生成 English 和 Français；只重新翻译发生变化的字段。</p>
						</div>
						<button type="button" className="studio-primary-button" onClick={startNewArticle}><Plus size={17} aria-hidden="true" />新增文章</button>
					</header>
					<div className="studio-list-toolbar">
						<label className="studio-search">
							<span className="sr-only">筛选文章</span>
							<input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="按标题、slug 或日期筛选…" />
						</label>
						<span className="studio-count">{articles.length} 篇文章</span>
					</div>
					{listError ? <p className="studio-form-error" role="alert">{listError}</p> : null}
					{listLoading && articles.length === 0 ? <p className="studio-loading-line" role="status">正在载入文章…</p> : (
						<div className="studio-article-list">
							{filteredArticles.map((item) => (
								<button key={item.slug} type="button" className="studio-article-row" onClick={() => openArticle(item.slug)}>
									<span className="studio-article-row-main">
										<span className="studio-article-row-title">{item.title}</span>
										<span className="studio-article-row-meta">{item.date} · /essays/{item.slug}</span>
									</span>
									<span className="studio-article-row-side">
										<span className={`studio-status ${item.isPublished ? 'is-live' : ''}`}>{item.isPublished ? '工作室版本已上线' : '博客当前仍为静态版本'}</span>
										<span className="studio-article-row-updated">更新于 {formatUpdated(item.updatedAt)}</span>
									</span>
								</button>
							))}
							{!listLoading && filteredArticles.length === 0 ? <p className="studio-loading-line">没有匹配的文章。</p> : null}
						</div>
					)}
				</div>
			</main>
		);
	}

	const isNew = view.kind === 'new';
	const previewFields = previewTab === 'zh'
		? { title: form.title, summary: form.summary, content: form.content }
		: article?.translations[previewTab] ?? null;

	return (
		<main id="main" className="studio-page">
			<div className="studio-topbar">
				<button type="button" className="studio-brand studio-brand-button" onClick={goToList}><span>Kertin</span> Studio</button>
				<div className="studio-topbar-actions">
					<button type="button" className="studio-text-button" onClick={goToList}><ArrowLeft size={15} aria-hidden="true" />文章列表</button>
					<ThemeToggle locale={locale} />
					<button type="button" className="studio-text-button" onClick={() => void logout()}><LogOut size={15} aria-hidden="true" />退出</button>
				</div>
			</div>
			<div className="studio-container studio-editor-container">
				{articleLoading || !formReady ? <p className="studio-loading-line" role="status">正在载入文章…</p> : articleError ? <p className="studio-form-error" role="alert">{articleError}</p> : (
					<form className="studio-editor" onSubmit={(event) => void saveArticle(event)}>
						<header className="studio-editor-heading">
							<div>
								<p className="studio-kicker">{isNew ? 'NEW ARTICLE' : 'EDIT ARTICLE'}</p>
								<h1>{isNew ? '新增文章' : '编辑文章'}</h1>
							</div>
							<div className="studio-editor-actions">
								{!isNew && article?.isPublished ? <a className="studio-view-link" href={`/zh/essays/${encodeURIComponent(article.slug)}`} target="_blank" rel="noreferrer">查看文章 <ArrowUpRight size={14} aria-hidden="true" /></a> : null}
								<button type="submit" className="studio-primary-button" disabled={saveBusy}><Save size={16} aria-hidden="true" />{saveBusy ? '正在保存并同步译文…' : '保存并发布'}</button>
							</div>
						</header>
						{!isNew && article && !article.isPublished ? <p className="studio-save-note">这篇文章目前仍显示静态版本。首次保存后会切换为工作室版本，以后前后台都以这里为准。</p> : null}
						{saveBusy ? <p className="studio-save-note" role="status">正在把中文改动发送给 DeepSeek 并同步到 English 和 Français，可能需要几十秒，请不要关闭页面。</p> : null}
						{saveError ? <p className="studio-form-error" role="alert">{saveError}</p> : null}
						{saveMessage ? <p className="studio-success" role="status">{saveMessage}</p> : null}
						<div className="studio-fields">
							<label className="studio-field studio-field-wide">
								<span>标题（中文）</span>
								<input value={form.title} onChange={(event) => updateForm({ title: event.target.value })} maxLength={200} placeholder="文章标题" />
							</label>
							<label className="studio-field">
								<span>日期</span>
								<input type="date" value={form.date} onChange={(event) => updateForm({ date: event.target.value })} required />
							</label>
							<div className="studio-field">
								<span>专题（可多选）</span>
								<span className="studio-topic-row">
									{ESSAY_TOPICS.map((topic) => (
										<button key={topic} type="button" className={`studio-topic${form.topics.includes(topic) ? ' is-selected' : ''}`} aria-pressed={form.topics.includes(topic)} onClick={() => toggleTopic(topic)}>{TOPIC_LABELS[topic]}</button>
									))}
								</span>
							</div>
							<label className="studio-field">
								<span>Verdict</span>
								<select value={form.verdict} onChange={(event) => updateForm({ verdict: event.target.value as FormState['verdict'] })}>
									{Object.entries(VERDICT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
								</select>
							</label>
							<label className="studio-field studio-field-wide">
								<span>slug {isNew ? '（小写字母、数字和连字符）' : '（已有文章不可修改）'}</span>
								<input
									ref={slugInputRef}
									value={form.slug}
									onChange={(event) => updateForm({ slug: event.target.value })}
									readOnly={!isNew}
									placeholder="例如 2027-market-outlook"
									required
									pattern="[a-z0-9]+(-[a-z0-9]+)*"
								/>
							</label>
							<label className="studio-field studio-field-wide">
								<span>摘要（中文）</span>
								<textarea rows={3} value={form.summary} onChange={(event) => updateForm({ summary: event.target.value })} maxLength={800} placeholder="一两句话概括这篇文章" />
							</label>
							<label className="studio-field studio-field-wide">
								<span>标签（中文，用逗号分隔）</span>
								<input value={form.tags} onChange={(event) => updateForm({ tags: event.target.value })} placeholder="例如 市场, 估值, 美联储" />
							</label>
						</div>
						<div className="studio-editor-grid">
							<label className="studio-body-field">
								<span>正文（Markdown · 中文源稿）</span>
								<textarea value={form.content} onChange={(event) => updateForm({ content: event.target.value })} spellCheck={false} required />
							</label>
							<section className="studio-preview" aria-labelledby="studio-preview-title">
								<div className="studio-preview-head">
									<span id="studio-preview-title">实时预览</span>
									<div className="studio-preview-tabs" role="tablist" aria-label="预览语言">
										{PREVIEW_TABS.map((tab) => (
											<button key={tab.id} type="button" role="tab" aria-selected={previewTab === tab.id} className={previewTab === tab.id ? 'is-selected' : ''} onClick={() => setPreviewTab(tab.id)}>{tab.label}</button>
										))}
									</div>
								</div>
								<div className="studio-preview-body">
									{previewFields ? (
										<article lang={previewTab === 'zh' ? 'zh-CN' : previewTab === 'en' ? 'en' : 'fr'}>
											<h2>{previewFields.title || '（尚未填写标题）'}</h2>
											<p className="studio-preview-summary">{previewFields.summary}</p>
											{previewFields.content.trim() ? <ArticleMarkdown locale={previewTab}>{previewFields.content}</ArticleMarkdown> : <p className="studio-preview-empty">正文会显示在这里。</p>}
										</article>
									) : (
										<p className="studio-preview-empty">保存后会自动生成并显示{previewTab === 'en' ? ' English' : ' Français'} 译文。</p>
									)}
								</div>
								{previewTab !== 'zh' ? <p className="studio-preview-note">English 和 Français 由中文源稿自动生成；保存后更新。</p> : null}
							</section>
						</div>
					</form>
				)}
			</div>
		</main>
	);
}
