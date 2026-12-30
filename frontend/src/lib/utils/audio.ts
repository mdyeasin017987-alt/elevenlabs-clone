import type { VoiceCloneConstraints } from '#lib/types/voice';

const UNSAFE_FILENAME_CHARS = /[^a-zA-Z0-9._-]+/g;

export function sanitizeFilename(base: string, extension = 'mp3'): string {
	const cleanExt = extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'mp3';
	const normalized = base
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(UNSAFE_FILENAME_CHARS, '-')
		.replace(/-+/g, '-')
		.replace(/^[-.]+|[-.]+$/g, '')
		.slice(0, 64);

	const stem = normalized || 'talkingbirds-audio';
	return `${stem}.${cleanExt}`;
}

export function revokeObjectUrl(url: string | null | undefined): void {
	if (!url || typeof URL === 'undefined') return;
	if (url.startsWith('blob:')) {
		try {
			URL.revokeObjectURL(url);
		} catch {
			// Ignore browser revocation errors for already-revoked URLs.
		}
	}
}

export interface AudioFileValidationResult {
	readonly valid: boolean;
	readonly errors: readonly string[];
}

const ALLOWED_EXTENSION_MIME: Record<string, readonly string[]> = {
	wav: ['audio/wav', 'audio/x-wav', 'audio/wave'],
	mp3: ['audio/mpeg', 'audio/mp3'],
	m4a: ['audio/mp4', 'audio/x-m4a', 'audio/aac'],
	mp4: ['audio/mp4'],
	ogg: ['audio/ogg', 'application/ogg'],
	webm: ['audio/webm'],
	flac: ['audio/flac', 'audio/x-flac']
};

export function hasSupportedAudioSignature(header: Uint8Array, ext: string): boolean {
	if (header.length < 4) return false;
	// RIFF....WAVE
	if (
		header[0] === 0x52 &&
		header[1] === 0x49 &&
		header[2] === 0x46 &&
		header[3] === 0x46
	) {
		return ext === 'wav';
	}
	// ID3 or MP3 frame sync (0xFF 0xE0..0xFF)
	if (
		(header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) ||
		(header[0] === 0xff && (header[1] & 0xe0) === 0xe0)
	) {
		return ext === 'mp3';
	}
	// OggS
	if (
		header[0] === 0x4f &&
		header[1] === 0x67 &&
		header[2] === 0x67 &&
		header[3] === 0x53
	) {
		return ext === 'ogg';
	}
	// fLaC
	if (
		header[0] === 0x66 &&
		header[1] === 0x4c &&
		header[2] === 0x61 &&
		header[3] === 0x43
	) {
		return ext === 'flac';
	}
	// WebM / EBML
	if (
		header[0] === 0x1a &&
		header[1] === 0x45 &&
		header[2] === 0xdf &&
		header[3] === 0xa3
	) {
		return ext === 'webm';
	}
	// MP4 / M4A ftyp at offset 4
	if (
		header.length >= 8 &&
		header[4] === 0x66 &&
		header[5] === 0x74 &&
		header[6] === 0x79 &&
		header[7] === 0x70
	) {
		return ext === 'm4a' || ext === 'mp4';
	}
	return false;
}

export async function validateAudioUploadFiles(
	files: readonly File[],
	constraints: VoiceCloneConstraints
): Promise<AudioFileValidationResult> {
	const errors: string[] = [];

	if (files.length < constraints.minFiles) {
		errors.push(`Select at least ${constraints.minFiles} audio sample file(s).`);
		return { valid: false, errors };
	}

	if (files.length > constraints.maxFiles) {
		errors.push(`You can upload at most ${constraints.maxFiles} sample files at once.`);
	}

	const allowedMimeSet = new Set(constraints.allowedMimeTypes.map((m) => m.toLowerCase()));

	for (const file of files) {
		if (file.size === 0) {
			errors.push(`"${file.name}" is empty.`);
			continue;
		}
		if (file.size > constraints.maxFileSizeBytes) {
			const maxMb = (constraints.maxFileSizeBytes / (1024 * 1024)).toFixed(1);
			errors.push(`"${file.name}" exceeds the ${maxMb} MB limit.`);
		}

		const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
		const expectedMimes = ALLOWED_EXTENSION_MIME[ext];
		const mime = file.type.toLowerCase();

		if (!expectedMimes && (!mime || !allowedMimeSet.has(mime))) {
			errors.push(`"${file.name}" has an unsupported file type.`);
			continue;
		}

		if (mime && !allowedMimeSet.has(mime)) {
			errors.push(`"${file.name}" (${mime}) is not an accepted audio MIME type.`);
			continue;
		}

		// Inspect magic bytes where browser File.slice/arrayBuffer is available.
		if (typeof file.slice === 'function') {
			try {
				const slice = file.slice(0, 16);
				const buf = new Uint8Array(await slice.arrayBuffer());
				if (ext && ALLOWED_EXTENSION_MIME[ext] && buf.length >= 4 && !hasSupportedAudioSignature(buf, ext)) {
					errors.push(`"${file.name}" file contents do not match its .${ext} audio header.`);
				}
			} catch {
				// Defer authoritative signature check to backend if browser blocks slice read.
			}
		}
	}

	return { valid: errors.length === 0, errors };
}

/**
 * Generates a small valid PCM WAV Data URI for deterministic mock audio playback & download tests.
 * Clearly labeled as mock audio; never used in live production mode.
 */
export function createMockToneWavDataUri(durationSeconds = 2, frequencyHz = 330): string {
	const sampleRate = 8000;
	const clampedDuration = Math.max(0.5, Math.min(durationSeconds, 6));
	const sampleCount = Math.floor(sampleRate * clampedDuration);
	const dataSize = sampleCount * 2;
	const buffer = new ArrayBuffer(44 + dataSize);
	const view = new DataView(buffer);

	const writeAscii = (offset: number, text: string) => {
		for (let i = 0; i < text.length; i++) {
			view.setUint8(offset + i, text.charCodeAt(i));
		}
	};

	writeAscii(0, 'RIFF');
	view.setUint32(4, 36 + dataSize, true);
	writeAscii(8, 'WAVE');
	writeAscii(12, 'fmt ');
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * 2, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	writeAscii(36, 'data');
	view.setUint32(40, dataSize, true);

	for (let i = 0; i < sampleCount; i++) {
		const t = i / sampleRate;
		const fadeIn = Math.min(1, t / 0.08);
		const fadeOut = Math.min(1, (clampedDuration - t) / 0.12);
		const envelope = Math.min(fadeIn, fadeOut);
		const sample = Math.sin(2 * Math.PI * frequencyHz * t) * 0.16 * envelope;
		view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
	}

	const bytes = new Uint8Array(buffer);
	let binary = '';
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}

	const base64 = btoa(binary);

	return `data:audio/wav;base64,${base64}`;
}
