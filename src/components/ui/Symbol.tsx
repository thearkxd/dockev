interface SymbolProps {
	name: string;
	size?: number;
	className?: string;
	filled?: boolean;
}

/** Material Symbols (bundled locally). Decorative by default. */
export function Symbol({ name, size = 16, className = "", filled = false }: SymbolProps) {
	return (
		<span
			aria-hidden="true"
			className={`material-symbols-outlined leading-none ${className}`}
			style={{
				fontSize: size,
				width: size,
				height: size,
				fontVariationSettings: `"FILL" ${filled ? 1 : 0}, "wght" 350, "GRAD" 0, "opsz" 20`
			}}
		>
			{name}
		</span>
	);
}
