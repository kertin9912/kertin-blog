import { useEffect, useState } from 'react';

export default function ReadingProgress() {
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		let frame = 0;
		function update() {
			frame = 0;
			const root = document.documentElement;
			const total = root.scrollHeight - window.innerHeight;
			setProgress(total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0);
		}
		function onChange() {
			if (!frame) frame = window.requestAnimationFrame(update);
		}
		update();
		window.addEventListener('scroll', onChange, { passive: true });
		window.addEventListener('resize', onChange);
		return () => {
			if (frame) window.cancelAnimationFrame(frame);
			window.removeEventListener('scroll', onChange);
			window.removeEventListener('resize', onChange);
		};
	}, []);

	return (
		<div className="reading-progress" aria-hidden="true">
			<div className="reading-progress-fill" style={{ transform: `scaleX(${progress})` }} />
		</div>
	);
}
