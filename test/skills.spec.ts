import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const root = process.cwd();
const python = process.env.PYTHON ?? 'python3';
const skillOrder = ['equity-valuation', 'ai-capex-tracker', 'watchlist-sentinel', 'report-writer', 'research-mcp'];
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kertin-skills-test-'));

function run(args: string[], options: { input?: string; cwd?: string } = {}) {
	return spawnSync(python, args, {
		cwd: options.cwd ?? root,
		input: options.input,
		encoding: 'utf8',
		timeout: 60_000,
	});
}

function parseFrontmatter(text: string) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/u.exec(text);
	if (!match?.[1]) throw new Error('Missing frontmatter');
	const fields: Record<string, string> = {};
	for (const line of match[1].split(/\r?\n/u)) {
		const separator = line.indexOf(':');
		if (separator < 0) continue;
		fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim().replace(/^["']|["']$/gu, '');
	}
	return fields;
}

beforeAll(() => {
	run(['-c', 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', path.join(root, 'public/skills/kertin-skills.zip'), tempDir]);
});

afterAll(() => {
	fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('portable Agent Skills', () => {
	it('ships five valid SKILL.md folders, checksummed archives and offline install docs', () => {
		const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/skills/manifest.json'), 'utf8')) as {
			skills: Array<{ name: string; description: string; bytes: number; sha256: string; download: string; files: string[] }>;
			bundle: { download: string; bytes: number; sha256: string };
		};
		expect(manifest.skills.map((skill) => skill.name)).toEqual(skillOrder);
		const install = fs.readFileSync(path.join(root, 'skills/INSTALL.md'), 'utf8');
		expect(install).toContain('~/.claude/skills/');
		expect(install).toContain('~/.agents/skills/');
		expect(install).toContain('$DSH_HOME/skills/');
		expect(install).toContain('codex/config.toml');
		for (const skill of manifest.skills) {
			const fields = parseFrontmatter(fs.readFileSync(path.join(root, 'skills', skill.name, 'SKILL.md'), 'utf8'));
			expect(fields.name).toBe(skill.name);
			expect(fields.description.length).toBeGreaterThan(40);
			expect(fields.description.length).toBeLessThanOrEqual(1024);
			expect(skill.description).toBe(fields.description);
			expect(skill.download).toBe(`/skills/${skill.name}.zip`);
			expect(skill.files).toContain(`${skill.name}/SKILL.md`);
			expect(skill.files).toContain(`${skill.name}/INSTALL.md`);
			expect(skill.files).toContain(`${skill.name}/LICENSE`);
			const archive = fs.readFileSync(path.join(root, 'public/skills', `${skill.name}.zip`));
			expect(archive.length).toBe(skill.bytes);
			expect(crypto.createHash('sha256').update(archive).digest('hex')).toBe(skill.sha256);
		}
		const bundle = fs.readFileSync(path.join(root, 'public/skills/kertin-skills.zip'));
		expect(bundle.length).toBe(manifest.bundle.bytes);
		expect(crypto.createHash('sha256').update(bundle).digest('hex')).toBe(manifest.bundle.sha256);
	});

	it('runs every tool directly from the downloaded and extracted bundle', () => {
		const valuation = run([path.join(tempDir, 'equity-valuation/scripts/equity_valuation.py'), '--input', path.join(tempDir, 'equity-valuation/examples/northstar.json'), '--format', 'json']);
		expect(valuation.status, valuation.stderr).toBe(0);
		const valuationModel = JSON.parse(valuation.stdout);
		expect(valuationModel.dcf.wacc).toBeCloseTo(0.0893925, 5);
		expect(valuationModel.dcf.value_per_share).toBeGreaterThan(0);
		expect(valuationModel.scenarios.map((scenario: { name: string }) => scenario.name)).toEqual(['Bear', 'Base', 'Bull']);
		expect(valuationModel.relative.reference.value_per_share).toBeGreaterThan(0);
		expect(valuationModel.nav.value_per_share).toBeGreaterThan(0);

		const capex = run([path.join(tempDir, 'ai-capex-tracker/scripts/track.py'), '--input', path.join(tempDir, 'ai-capex-tracker/examples/hyperscaler-sample.csv'), '--format', 'json']);
		expect(capex.status, capex.stderr).toBe(0);
		const capexModel = JSON.parse(capex.stdout);
		expect(capexModel.company_count).toBe(3);
		const ncloud = capexModel.companies.find((company: { ticker: string }) => company.ticker === 'NCLD');
		expect(ncloud.ttm.fcf).toBe(600);
		expect(ncloud.flags).toContain('Capex is growing faster than revenue year over year');
		const aurora = capexModel.companies.find((company: { ticker: string }) => company.ticker === 'AURC');
		expect(aurora.latest.fcf).toBe(-20);

		const watchlist = run([path.join(tempDir, 'watchlist-sentinel/scripts/sentinel.py'), '--input', path.join(tempDir, 'watchlist-sentinel/examples/observations-sample.json'), '--format', 'json']);
		expect(watchlist.status, watchlist.stderr).toBe(0);
		const watchlistModel = JSON.parse(watchlist.stdout);
		expect(watchlistModel.sample).toBe(true);
		expect(watchlistModel.configured_companies).toBe(11);
		expect(watchlistModel.status_counts).toEqual({ at_risk: 1, watch: 2, intact: 8 });
		expect(watchlistModel.companies.map((company: { ticker: string }) => company.ticker)).toContain('BRK.B');

		const report = run([path.join(tempDir, 'report-writer/scripts/report.py'), '--input', path.join(tempDir, 'report-writer/examples/weekly-sample.json')]);
		expect(report.status, report.stderr).toBe(0);
		expect(report.stdout).toContain('SAMPLE DRAFT');
		expect(report.stdout).toContain('[1](<https://example.com/sample/fomc-statement>)');
		expect(report.stdout).toContain('All posts are coauthored by AI. This is not investment advice, just a personal record.');

		const search = run([path.join(tempDir, 'research-mcp/scripts/server.py'), '--blog-dir', path.join(root, 'public'), '--offline', '--search', 'AI capex', '--limit', '2']);
		expect(search.status, search.stderr).toBe(0);
		const searchModel = JSON.parse(search.stdout);
		expect(searchModel.results).toHaveLength(2);
		expect(searchModel.results[0].slug).toBe('amzn-26q2-aws-accelerates');
		const verdict = run([path.join(tempDir, 'research-mcp/scripts/server.py'), '--blog-dir', path.join(root, 'public'), '--offline', '--verdict', 'market-is-still-in-lalaland']);
		expect(verdict.status, verdict.stderr).toBe(0);
		expect(JSON.parse(verdict.stdout).verdict).toBe('wrong');
	});

	it('serves MCP initialize, tools/list and tools/call over stdio', () => {
		const messages = [
			{ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
			{ jsonrpc: '2.0', method: 'notifications/initialized' },
			{ jsonrpc: '2.0', id: 2, method: 'tools/list' },
			{ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_essays', arguments: { query: 'AI capex', limit: 1 } } },
			{ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_verdict', arguments: { slug: 'market-is-still-in-lalaland' } } },
		].map((message) => JSON.stringify(message)).join('\n') + '\n';
		const result = run([
			path.join(tempDir, 'research-mcp/scripts/server.py'),
			'--blog-dir', path.join(root, 'public'),
			'--offline',
		], { input: messages });
		expect(result.status, result.stderr).toBe(0);
		const replies = result.stdout.trim().split('\n').map((line) => JSON.parse(line) as { id: number; result: Record<string, any> });
		expect(replies).toHaveLength(4);
		const byId = new Map(replies.map((reply) => [reply.id, reply]));
		expect(byId.get(1)?.result.serverInfo).toEqual({ name: 'kertin-research-mcp', version: '1.0.0' });
		expect(byId.get(1)?.result.capabilities).toEqual({ tools: {} });
		expect((byId.get(2)?.result.tools as Array<{ name: string }>).map((tool) => tool.name)).toEqual(['search_essays', 'get_essay', 'get_verdict']);
		const searchResult = byId.get(3)?.result.content?.[0]?.text as string;
		expect(JSON.parse(searchResult).results[0].slug).toBe('amzn-26q2-aws-accelerates');
		const verdictResult = JSON.parse(byId.get(4)?.result.content?.[0]?.text as string);
		expect(verdictResult.verdict).toBe('wrong');
		expect(verdictResult.note).toContain('later proven wrong');
	});
});
