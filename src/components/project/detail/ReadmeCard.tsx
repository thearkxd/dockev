import { useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
	h1: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-semibold tracking-tight first:mt-0">{children}</h3>,
	h2: ({ children }) => <h4 className="mb-2 mt-5 text-[15px] font-semibold first:mt-0">{children}</h4>,
	h3: ({ children }) => <h5 className="mb-1.5 mt-4 font-semibold first:mt-0">{children}</h5>,
	p: ({ children }) => <p className="my-2.5 leading-relaxed text-text-secondary">{children}</p>,
	a: ({ href, children }) => (
		<a
			href={href}
			onClick={(e) => {
				e.preventDefault();
				if (href && /^https?:/.test(href)) window.dockevWindow?.openExternal(href);
			}}
			className="text-text-primary underline decoration-border-strong underline-offset-2 hover:decoration-text-primary"
		>
			{children}
		</a>
	),
	ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1 pl-5 text-text-secondary marker:text-text-muted">{children}</ul>,
	ol: ({ children }) => <ol className="my-2.5 list-decimal space-y-1 pl-5 text-text-secondary marker:text-text-muted">{children}</ol>,
	code: ({ children, className }) =>
		className ? (
			<code className="font-mono text-xs">{children}</code>
		) : (
			<code className="rounded bg-elevated px-1 py-px font-mono text-[12px] text-text-primary">{children}</code>
		),
	pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-lg border border-border-dark bg-background-dark p-3 font-mono text-xs leading-relaxed text-text-secondary">{children}</pre>,
	blockquote: ({ children }) => <blockquote className="my-3 border-l-2 border-border-strong pl-3 text-text-muted">{children}</blockquote>,
	hr: () => <hr className="my-5 border-border-dark" />,
	img: ({ src, alt }) => (typeof src === "string" && /^https:/.test(src) ? <img src={src} alt={alt ?? ""} className="inline-block max-h-6 align-middle" /> : null),
	table: ({ children }) => (
		<div className="my-3 overflow-x-auto">
			<table className="w-full border-collapse text-left text-xs">{children}</table>
		</div>
	),
	th: ({ children }) => <th className="border-b border-border-dark px-2 py-1.5 font-medium">{children}</th>,
	td: ({ children }) => <td className="border-b border-hairline px-2 py-1.5 text-text-secondary">{children}</td>
};

export function ReadmeCard({ readme, truncated }: { readme: string; truncated?: boolean }) {
	const [expanded, setExpanded] = useState(false);
	const long = readme.length > 1200;
	return (
		<section aria-labelledby="readme-heading" className="card px-6 py-5">
			<h2 id="readme-heading" className="section-label mb-3">
				README
			</h2>
			<div className={`relative ${long && !expanded ? "max-h-[320px] overflow-hidden" : ""}`}>
				<Markdown components={components} remarkPlugins={[remarkGfm]} skipHtml>
					{readme}
				</Markdown>
				{long && !expanded && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-surface-dark to-transparent" />}
			</div>
			{long && (
				<button className="mt-3 text-xs text-text-secondary hover:text-text-primary" onClick={() => setExpanded(!expanded)}>
					{expanded ? "Show less" : "Read more"}
				</button>
			)}
			{expanded && truncated && <p className="mt-2 text-2xs text-text-muted">README truncated at 64 KB.</p>}
		</section>
	);
}
