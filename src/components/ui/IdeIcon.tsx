import { Icon } from "@iconify/react";
import { getIDEIcon, ideInitials } from "../../utils/ideUtils";

export function IdeIcon({ id, name, size = 16 }: { id: string; name: string; size?: number }) {
	const icon = id === "terminal" ? null : getIDEIcon(id);
	if (icon) return <Icon icon={icon} width={size} height={size} aria-hidden="true" />;
	return (
		<span
			aria-hidden="true"
			className="flex items-center justify-center rounded-[5px] bg-elevated-hover font-semibold text-text-secondary"
			style={{ width: size + 4, height: size + 4, fontSize: Math.max(9, size * 0.55) }}
		>
			{id === "terminal" ? ">_" : ideInitials(name)}
		</span>
	);
}
