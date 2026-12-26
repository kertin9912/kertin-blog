export default function BrandMark({ className }: { className?: string }) {
	return (
		<svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
			<circle cx="20" cy="20" r="18.25" stroke="currentColor" strokeWidth="1.2" />
			<path d="M20 3.5v33" stroke="currentColor" strokeWidth="1" opacity=".16" />
			<path d="M7.9 25.3c4.6-.1 6.6-5.5 10.6-5.5 4.3 0 5.5 5.7 10.8 1.8 1.1-.8 2-1.7 3-2.8" stroke="var(--accent)" strokeWidth="1.7" strokeLinecap="round" />
			<circle cx="32.4" cy="18.7" r="2" fill="var(--accent)" />
		</svg>
	);
}
