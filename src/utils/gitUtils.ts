export interface RemoteInfo {
	url: string;
	host: "github" | "gitlab" | "bitbucket" | "other";
	label: string;
}

/** Converts a git remote (SSH or HTTPS) into a browsable https URL. */
export function getRemoteWebUrl(remote: string | null | undefined): RemoteInfo | null {
	if (!remote) return null;
	let url = remote.trim();
	const scp = url.match(/^[\w.-]+@([^:]+):(.+)$/); // git@github.com:user/repo.git
	if (scp) url = `https://${scp[1]}/${scp[2]}`;
	url = url.replace(/^ssh:\/\/(?:[^@]+@)?([^/:]+)(?::\d+)?\//, "https://$1/").replace(/^git:\/\//, "https://");
	url = url.replace(/^(https?:\/\/)[^@/]+@/, "$1"); // strip credentials
	url = url.replace(/\.git\/?$/, "");
	if (!/^https?:\/\//.test(url)) return null;
	const hostname = new URL(url).hostname;
	if (hostname.includes("github")) return { url, host: "github", label: "GitHub" };
	if (hostname.includes("gitlab")) return { url, host: "gitlab", label: "GitLab" };
	if (hostname.includes("bitbucket")) return { url, host: "bitbucket", label: "Bitbucket" };
	return { url, host: "other", label: hostname };
}
