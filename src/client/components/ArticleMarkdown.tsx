import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Locale } from '../lib/locale';
import { rehypeStockSymbols } from '../lib/stockSymbols';

export default function ArticleMarkdown({ children, locale }: { children: string; locale: Locale }) {
	return (
		<div className="prose" lang={locale === 'zh' ? 'zh-CN' : 'en'}>
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				rehypePlugins={[rehypeStockSymbols]}
				components={{
					a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
					img: ({ node: _node, alt, title, ...props }) => (
						<span className="article-figure">
							<span className="article-figure-frame">
								<img {...props} alt={alt ?? ''} loading="lazy" decoding="async" />
							</span>
							{title ? <span className="article-figure-caption">{title}</span> : null}
						</span>
					),
					table: ({ node: _node, ...props }) => <div className="table-scroll"><table {...props} /></div>,
				}}
			>
				{children}
			</ReactMarkdown>
		</div>
	);
}
