import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getCopy } from '../lib/i18n';
import { parseRoute } from '../lib/routes';

type Props = { children: ReactNode };
type State = { failed: boolean };

export default class AppErrorBoundary extends Component<Props, State> {
	state: State = { failed: false };

	static getDerivedStateFromError(): State {
		return { failed: true };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error('App render failed', error, info.componentStack);
	}

	render() {
		if (!this.state.failed) return this.props.children;
		const c = getCopy(parseRoute(window.location.pathname).locale);
		return (
			<main id="main" className="archive-page" role="alert">
				<div className="container">
					<div className="empty-year">
						<p className="empty-title">{c.recovery.title}</p>
						<p className="site-error-body">{c.recovery.body}</p>
						<button type="button" className="site-error-reload" onClick={() => window.location.reload()}>
							{c.recovery.reload}
						</button>
					</div>
				</div>
			</main>
		);
	}
}
