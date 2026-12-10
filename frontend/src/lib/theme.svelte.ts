import type { PaletteId } from '#lib/types/user';

export const palettes = [
	{ id: 'ink', label: 'Ink' },
	{ id: 'blue', label: 'Blue' },
	{ id: 'violet', label: 'Violet' },
	{ id: 'emerald', label: 'Emerald' },
	{ id: 'rose', label: 'Rose' }
] as const;

export type { PaletteId };

const VALID_PALETTES = new Set<string>(palettes.map((p) => p.id));
const STORAGE_KEY = 'vocalis-palette';

export function isValidPalette(value: string | null | undefined): value is PaletteId {
	return Boolean(value && VALID_PALETTES.has(value));
}

export function getSavedPalette(): PaletteId {
	if (typeof window === 'undefined') return 'ink';
	try {
		const saved = window.localStorage.getItem(STORAGE_KEY);
		if (isValidPalette(saved)) return saved;
	} catch {
		// Private mode or blocked storage.
	}
	return 'ink';
}

export function applyPalette(id: PaletteId): void {
	if (typeof document === 'undefined') return;
	if (!isValidPalette(id)) return;
	document.documentElement.setAttribute('data-palette', id);
	try {
		window.localStorage.setItem(STORAGE_KEY, id);
	} catch {
		// Ignore storage failure; DOM attribute is still updated.
	}
}

// Legacy browser-safe reactive helper preserved for gradual migration.
export const theme = $state<{ palette: PaletteId }>({ palette: 'ink' });

export function loadPalette(): void {
	theme.palette = getSavedPalette();
}

export function setPalette(id: PaletteId): void {
	if (!isValidPalette(id)) return;
	theme.palette = id;
	applyPalette(id);
}
