import 'katex/dist/katex.min.css';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { HTML_LANG, type Locale } from '../lib/locale';
import { rehypeStockSymbols } from '../lib/stockSymbols';

export default function GuideMarkdown({ children, locale }: { children: string; locale: Locale }) {
	return (
		<div className="prose" lang={HTML_LANG[locale]}>
			<ReactMarkdown
				remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: false }]]}
				rehypePlugins={[rehypeStockSymbols, rehypeKatex]}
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
