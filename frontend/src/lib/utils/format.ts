export const LANGUAGE_LABELS: Record<string, string> = {
	'bn-BD': 'Bangla (Bangladesh)',
	'en-US': 'English (United States)',
	'en-GB': 'English (United Kingdom)',
	'hi-IN': 'Hindi (India)',
	'es-ES': 'Spanish (Spain)',
	'fr-FR': 'French (France)',
	'ar-SA': 'Arabic (Saudi Arabia)',
	'pt-BR': 'Portuguese (Brazil)',
	'ja-JP': 'Japanese (Japan)'
};

export function languageLabel(code: string): string {
	return LANGUAGE_LABELS[code] ?? code;
}

export function shortLanguageLabel(code: string): string {
	const full = languageLabel(code);
	return full.split(' (')[0] || code;
}

export function formatDurationSeconds(seconds: number | undefined): string {
	if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '0:00';
	const total = Math.round(seconds);
	const mins = Math.floor(total / 60);
	const secs = total % 60;
	return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(isoDate: string, now: Date = new Date()): string {
	const parsed = Date.parse(isoDate);
	if (Number.isNaN(parsed)) return isoDate;

	const diffSeconds = Math.round((now.getTime() - parsed) / 1000);
	if (diffSeconds < 45) return 'Just now';
	const diffMinutes = Math.round(diffSeconds / 60);
	if (diffMinutes < 60) return `${diffMinutes} min ago`;
	const diffHours = Math.round(diffMinutes / 60);
	if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
	const diffDays = Math.round(diffHours / 24);
	if (diffDays === 1) return 'Yesterday';
	if (diffDays < 30) return `${diffDays} days ago`;

	return formatDateTime(isoDate);
}

export function formatDateTime(isoDate: string): string {
	const parsed = new Date(isoDate);
	if (Number.isNaN(parsed.getTime())) return isoDate;
	return new Intl.DateTimeFormat('en-US', {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(parsed);
}

export function formatBytes(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
	if (bytes < 1024) return `${bytes} B`;
	const kb = bytes / 1024;
	if (kb < 1024) return `${kb.toFixed(1)} KB`;
	const mb = kb / 1024;
	return `${mb.toFixed(2)} MB`;
}

export function formatNumber(value: number): string {
	if (!Number.isFinite(value)) return '0';
	return new Intl.NumberFormat('en-US').format(value);
}

export function formatUsdCents(cents: number): string {
	if (!Number.isFinite(cents)) return '$0.00';
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD'
	}).format(cents / 100);
}

export function truncateText(text: string, maxLength = 120): string {
	const clean = text.trim();
	if (clean.length <= maxLength) return clean;
	return `${clean.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function getAvatarInitial(name: string | null | undefined, fallback = 'V'): string {
	const trimmed = name?.trim() ?? '';
	if (!trimmed) return fallback;
	const firstChar = Array.from(trimmed)[0];
	return firstChar ? firstChar.toUpperCase() : fallback;
}
