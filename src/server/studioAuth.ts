export const STUDIO_COOKIE = 'blog_studio_session';
export const STUDIO_COOKIE_PATH = '/api/studio';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_CODE_PATTERN = /^\d{6}$/u;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array) {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/u, '');
}

function fromBase64Url(value: string) {
	const padded = value.replace(/-/gu, '+').replace(/_/gu, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
	const binary = atob(padded);
	return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function hmac(secret: string, value: string): Promise<Uint8Array> {
	const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

function decodeBase32(value: string): Uint8Array<ArrayBuffer> | null {
	const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
	const normalized = value.toUpperCase().replace(/[\s=-]/gu, '');
	if (!normalized) return null;
	let buffer = 0;
	let bits = 0;
	const decoded: number[] = [];
	for (const character of normalized) {
		const index = alphabet.indexOf(character);
		if (index < 0) return null;
		buffer = (buffer << 5) | index;
		bits += 5;
		if (bits >= 8) {
			bits -= 8;
			decoded.push((buffer >>> bits) & 0xff);
			buffer &= (1 << bits) - 1;
		}
	}
	return decoded.length ? Uint8Array.from(decoded) : null;
}

function counterBytes(counter: number): Uint8Array<ArrayBuffer> {
	const bytes = new Uint8Array(8);
	let remaining = BigInt(counter);
	for (let index = bytes.length - 1; index >= 0; index -= 1) {
		bytes[index] = Number(remaining & 0xffn);
		remaining >>= 8n;
	}
	return bytes;
}

async function hotp(secret: Uint8Array<ArrayBuffer>, counter: number) {
	const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
	const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBytes(counter)));
	const offset = digest[digest.length - 1]! & 0x0f;
	const binary = ((digest[offset]! & 0x7f) << 24)
		| ((digest[offset + 1]! & 0xff) << 16)
		| ((digest[offset + 2]! & 0xff) << 8)
		| (digest[offset + 3]! & 0xff);
	return String(binary % (10 ** TOTP_DIGITS)).padStart(TOTP_DIGITS, '0');
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array) {
	if (left.length !== right.length) return false;
	let difference = 0;
	for (let index = 0; index < left.length; index += 1) difference |= left[index]! ^ right[index]!;
	return difference === 0;
}

export async function generateStudioTotpCode(secret: string, timestamp = Date.now()) {
	const decoded = decodeBase32(secret);
	if (!decoded) throw new Error('TOTP_SECRET must be a valid Base32 value.');
	return hotp(decoded, Math.floor(timestamp / (TOTP_STEP_SECONDS * 1000)));
}

export async function matchingStudioTotpCounter(secret: string, supplied: string, timestamp = Date.now()) {
	if (!TOTP_CODE_PATTERN.test(supplied)) return null;
	const decoded = decodeBase32(secret);
	if (!decoded) {
		console.error(JSON.stringify({ event: 'studio_totp_secret_invalid' }));
		return null;
	}
	const currentCounter = Math.floor(timestamp / (TOTP_STEP_SECONDS * 1000));
	for (const counter of [currentCounter, currentCounter - 1, currentCounter + 1]) {
		const expected = await hotp(decoded, counter);
		if (constantTimeEqual(encoder.encode(expected), encoder.encode(supplied))) return counter;
	}
	return null;
}

export async function claimStudioTotpCounter(db: D1Database, counter: number) {
	const result = await db.prepare(`UPDATE blog_studio_totp_state
		SET last_counter = ?, updated_at = ?
		WHERE id = 1 AND last_counter < ?`)
		.bind(counter, new Date().toISOString(), counter)
		.run();
	return (result.meta.changes ?? 0) === 1;
}

export async function createStudioSession(env: Pick<Env, 'SESSION_SECRET'>) {
	if (!env.SESSION_SECRET) throw new Error('Studio sessions are not configured.');
	const payload = toBase64Url(encoder.encode(JSON.stringify({ exp: Date.now() + SESSION_DURATION_MS })));
	const signature = toBase64Url(await hmac(env.SESSION_SECRET, payload));
	return `${payload}.${signature}`;
}

export async function authenticatedStudio(env: Pick<Env, 'SESSION_SECRET'>, token: string | undefined) {
	if (!token || !env.SESSION_SECRET) return false;
	const [payload, signature, extra] = token.split('.');
	if (!payload || !signature || extra) return false;
	try {
		const expected = await hmac(env.SESSION_SECRET, payload);
		if (!constantTimeEqual(expected, fromBase64Url(signature))) return false;
		const data = JSON.parse(decoder.decode(fromBase64Url(payload))) as { exp?: number };
		return typeof data.exp === 'number' && data.exp > Date.now();
	} catch {
		return false;
	}
}
