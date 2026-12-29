#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BLOG_URL = 'https://kertin-blog.kkertin1214.workers.dev';
const MAX_BATCH = 15;

function readDevVar(name) {
	const file = path.join(root, '.dev.vars');
	if (!fs.existsSync(file)) return '';
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/u)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const separator = trimmed.indexOf('=');
		if (separator < 0 || trimmed.slice(0, separator).trim() !== name) continue;
		let value = trimmed.slice(separator + 1).trim();
		if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
			value = value.slice(1, -1);
		}
		return value;
	}
	return '';
}

function positiveInteger(raw, fallback, label, maximum = Number.MAX_SAFE_INTEGER) {
	const value = raw === undefined || raw === '' ? fallback : Number(raw);
	if (!Number.isInteger(value) || value < 1 || value > maximum) {
		throw new Error(`${label} must be an integer from 1 to ${maximum}.`);
	}
	return value;
}

async function main() {
	const token = (process.env.ASIDE_SYNC_SECRET || readDevVar('ASIDE_SYNC_SECRET')).trim();
	if (!token) throw new Error('ASIDE_SYNC_SECRET is required (environment or .dev.vars).');
	const blogUrl = (process.env.BLOG_URL || DEFAULT_BLOG_URL).replace(/\/+$/u, '');
	const parsedUrl = new URL(blogUrl);
	if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') throw new Error('BLOG_URL must be an HTTP(S) URL.');
	const limit = positiveInteger(process.env.FINANCE_SYNC_BATCH, 10, 'FINANCE_SYNC_BATCH', MAX_BATCH);

	let offset = 0;
	let copied = 0;
	let skipped = 0;
	let removed = 0;
	for (let request = 0; request < 10_000; request += 1) {
		const response = await fetch(`${blogUrl}/api/sync/finance-media?offset=${offset}&limit=${limit}`, {
			method: 'POST',
			headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(120_000),
		});
		const text = await response.text();
		if (!response.ok) throw new Error(`Sync request failed with HTTP ${response.status}: ${text.slice(0, 300)}`);
		let result;
		try {
			result = JSON.parse(text);
		} catch {
			throw new Error('Sync endpoint returned invalid JSON.');
		}
		if (!result || typeof result !== 'object'
			|| !Number.isInteger(result.batch) || !Number.isInteger(result.total)
			|| !Number.isInteger(result.copied) || !Number.isInteger(result.skipped)
			|| !Number.isInteger(result.removed) || typeof result.complete !== 'boolean') {
			throw new Error('Sync endpoint returned an unexpected response.');
		}
		copied += result.copied;
		skipped += result.skipped;
		removed += result.removed;
		console.log(`offset ${offset}: batch ${result.batch}/${result.total}; copied ${result.copied}, skipped ${result.skipped}, removed ${result.removed}`);
		if (result.complete) {
			if (result.nextOffset !== null) throw new Error('Completed sync response must set nextOffset to null.');
			console.log(`Complete: ${result.total} allowlisted records in the blog; this run copied ${copied}, skipped ${skipped}, removed ${removed}.`);
			return;
		}
		if (!Number.isInteger(result.nextOffset) || result.nextOffset <= offset) {
			throw new Error('Sync endpoint returned an invalid nextOffset.');
		}
		offset = result.nextOffset;
	}
	throw new Error('Sync did not finish within the request limit.');
}

main().catch((error) => {
	console.error(`Finance media sync failed: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
});
