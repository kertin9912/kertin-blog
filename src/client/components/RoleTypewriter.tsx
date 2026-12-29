import { useEffect, useRef, useState } from 'react';

type TypewriterState = {
	isDeleting: boolean;
	wordIndex: number;
	charIndex: number;
};

export default function RoleTypewriter({ words, label }: { words: readonly string[]; label: string }) {
	const firstWord = words[0] ?? '';
	const [displayText, setDisplayText] = useState(firstWord);
	const [animated, setAnimated] = useState(false);
	const stateRef = useRef<TypewriterState>({ isDeleting: true, wordIndex: 0, charIndex: firstWord.length });

	useEffect(() => {
		const media = typeof window.matchMedia === 'function'
			? window.matchMedia('(prefers-reduced-motion: reduce)')
			: null;
		let timer: number | undefined;
		const stop = () => {
			if (timer !== undefined) window.clearTimeout(timer);
			timer = undefined;
		};
		const tick = () => {
			const currentWord = words[stateRef.current.wordIndex % words.length];
			if (!currentWord) return;
			const { isDeleting, wordIndex, charIndex } = stateRef.current;
			const nextCharIndex = charIndex + (isDeleting ? -1 : 1);
			let nextIsDeleting = isDeleting;
			let nextWordIndex = wordIndex;
			let delay = isDeleting ? 40 : 80;
			setDisplayText(currentWord.slice(0, nextCharIndex));
			if (!isDeleting && nextCharIndex === currentWord.length) {
				delay = 2000;
				nextIsDeleting = true;
			} else if (isDeleting && nextCharIndex === 0) {
				delay = 500;
				nextIsDeleting = false;
				nextWordIndex = wordIndex + 1;
			}
			stateRef.current = { isDeleting: nextIsDeleting, wordIndex: nextWordIndex, charIndex: nextCharIndex };
			timer = window.setTimeout(tick, delay);
		};
		const start = () => {
			stop();
			const nextFirst = words[0] ?? '';
			if (media?.matches) {
				setAnimated(false);
				setDisplayText(nextFirst);
				stateRef.current = { isDeleting: true, wordIndex: 0, charIndex: nextFirst.length };
				return;
			}
			setAnimated(true);
			setDisplayText(nextFirst);
			stateRef.current = { isDeleting: true, wordIndex: 0, charIndex: nextFirst.length };
			timer = window.setTimeout(tick, 2000);
		};
		start();
		media?.addEventListener('change', start);
		return () => {
			stop();
			media?.removeEventListener('change', start);
		};
	}, [words]);

	return (
		<span className="about-typewriter-slot">
			<span className="sr-only">{label}</span>
			<span className="about-typewriter" aria-hidden="true">
				<span>{displayText}</span>
				{animated ? <span className="about-typewriter-cursor" /> : null}
			</span>
		</span>
	);
}
