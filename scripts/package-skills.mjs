import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = path.join(root, 'skills');
const outputDir = path.join(root, 'public', 'skills');
const installPath = path.join(skillsDir, 'INSTALL.md');
const licensePath = path.join(skillsDir, 'LICENSE');

const SKILLS = [
	{ name: 'equity-valuation', entry: 'scripts/equity_valuation.py', example: 'examples/northstar.json' },
	{ name: 'ai-capex-tracker', entry: 'scripts/track.py', example: 'examples/hyperscaler-sample.csv' },
	{ name: 'watchlist-sentinel', entry: 'scripts/sentinel.py', example: 'examples/observations-sample.json', config: 'config/watchlist.json' },
	{ name: 'report-writer', entry: 'scripts/report.py', example: 'examples/weekly-sample.json' },
	{ name: 'research-mcp', entry: 'scripts/server.py' },
];

function walk(directory) {
	const entries = [];
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (entry.name === '__pycache__' || entry.name === '.DS_Store' || entry.name.endsWith('.pyc')) continue;
		const absolute = path.join(directory, entry.name);
		if (entry.isDirectory()) entries.push(...walk(absolute));
		else if (entry.isFile()) entries.push(absolute);
	}
	return entries;
}

function frontmatter(text) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/u.exec(text);
	if (!match?.[1]) throw new Error('SKILL.md is missing YAML frontmatter.');
	const fields = {};
	for (const line of match[1].split(/\r?\n/u)) {
		const separator = line.indexOf(':');
		if (separator < 0) continue;
		const key = line.slice(0, separator).trim();
		const value = line.slice(separator + 1).trim().replace(/^["']|["']$/gu, '');
		fields[key] = value;
	}
	return fields;
}

function crc32(buffer) {
	let crc = 0xFFFFFFFF;
	for (const byte of buffer) {
		crc ^= byte;
		for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1;
	}
	return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Fixed timestamp keeps generated archives reproducible. Files are stored
// without compression so output does not vary by zlib version.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
const UTF8_FLAG = 0x0800;

function createZip(entries) {
	const localParts = [];
	const centralParts = [];
	let offset = 0;
	for (const entry of [...entries].sort((left, right) => left.name.localeCompare(right.name))) {
		const name = Buffer.from(entry.name, 'utf8');
		const data = entry.data;
		const checksum = crc32(data);
		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034B50, 0);
		local.writeUInt16LE(20, 4);
		local.writeUInt16LE(UTF8_FLAG, 6);
		local.writeUInt16LE(0, 8);
		local.writeUInt16LE(DOS_TIME, 10);
		local.writeUInt16LE(DOS_DATE, 12);
		local.writeUInt32LE(checksum, 14);
		local.writeUInt32LE(data.length, 18);
		local.writeUInt32LE(data.length, 22);
		local.writeUInt16LE(name.length, 26);
		local.writeUInt16LE(0, 28);
		localParts.push(local, name, data);

		const central = Buffer.alloc(46);
		central.writeUInt32LE(0x02014B50, 0);
		central.writeUInt16LE(20, 4);
		central.writeUInt16LE(20, 6);
		central.writeUInt16LE(UTF8_FLAG, 8);
		central.writeUInt16LE(0, 10);
		central.writeUInt16LE(DOS_TIME, 12);
		central.writeUInt16LE(DOS_DATE, 14);
		central.writeUInt32LE(checksum, 16);
		central.writeUInt32LE(data.length, 20);
		central.writeUInt32LE(data.length, 24);
		central.writeUInt16LE(name.length, 28);
		central.writeUInt16LE(0, 30);
		central.writeUInt16LE(0, 32);
		central.writeUInt16LE(0, 34);
		central.writeUInt16LE(0, 36);
		central.writeUInt32LE(0, 38);
		central.writeUInt32LE(offset, 42);
		centralParts.push(central, name);
		offset += local.length + name.length + data.length;
	}
	const centralDirectory = Buffer.concat(centralParts);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054B50, 0);
	end.writeUInt16LE(0, 4);
	end.writeUInt16LE(0, 6);
	end.writeUInt16LE(entries.length, 8);
	end.writeUInt16LE(entries.length, 10);
	end.writeUInt32LE(centralDirectory.length, 12);
	end.writeUInt32LE(offset, 16);
	end.writeUInt16LE(0, 20);
	return Buffer.concat([...localParts, centralDirectory, end]);
}

function sha256(buffer) {
	return crypto.createHash('sha256').update(buffer).digest('hex');
}

function skillEntries(skill, includeDocs) {
	const directory = path.join(skillsDir, skill.name);
	if (!fs.existsSync(directory)) throw new Error(`Missing Skill directory: ${skill.name}`);
	const entries = walk(directory).map((file) => ({
		name: `${skill.name}/${path.relative(directory, file).replaceAll(path.sep, '/')}`,
		data: fs.readFileSync(file),
	}));
	if (includeDocs) {
		entries.push(
			{ name: `${skill.name}/INSTALL.md`, data: fs.readFileSync(installPath) },
			{ name: `${skill.name}/LICENSE`, data: fs.readFileSync(licensePath) },
		);
	}
	return entries;
}

function main() {
	const install = fs.readFileSync(installPath);
	const license = fs.readFileSync(licensePath);
	fs.mkdirSync(outputDir, { recursive: true });
	for (const name of fs.readdirSync(outputDir)) {
		if (name.endsWith('.zip') || name === 'manifest.json' || name === 'README.md') fs.rmSync(path.join(outputDir, name), { force: true });
	}
	const manifest = {
		schemaVersion: 1,
		name: 'Kertin Agent Skills',
		version: '1.0.0',
		install: {
			'claude-code': '~/.claude/skills/',
			codex: '~/.agents/skills/',
			'deepseek-harness': '$DSH_HOME/skills/',
		},
		skills: [],
		bundle: null,
	};
	const bundleEntries = [
		{ name: 'README.md', data: install },
		{ name: 'LICENSE', data: license },
	];
	for (const skill of SKILLS) {
		const directory = path.join(skillsDir, skill.name);
		const skillFile = path.join(directory, 'SKILL.md');
		if (!fs.existsSync(skillFile)) throw new Error(`Missing SKILL.md: ${skill.name}`);
		const fields = frontmatter(fs.readFileSync(skillFile, 'utf8'));
		if (fields.name !== skill.name) throw new Error(`${skill.name}: frontmatter name must match the directory.`);
		if (!fields.description || fields.description.length > 1024) throw new Error(`${skill.name}: description must be 1–1024 characters.`);
		if (!fs.existsSync(path.join(directory, skill.entry))) throw new Error(`${skill.name}: missing entry ${skill.entry}`);
		if (skill.example && !fs.existsSync(path.join(directory, skill.example))) throw new Error(`${skill.name}: missing example ${skill.example}`);
		if (skill.config && !fs.existsSync(path.join(directory, skill.config))) throw new Error(`${skill.name}: missing config ${skill.config}`);
		const entries = skillEntries(skill, true);
		const archive = createZip(entries);
		fs.writeFileSync(path.join(outputDir, `${skill.name}.zip`), archive);
		bundleEntries.push(...skillEntries(skill, false));
		manifest.skills.push({
			name: skill.name,
			description: fields.description,
			entry: skill.entry,
			example: skill.example ?? null,
			config: skill.config ?? null,
			files: entries.map((entry) => entry.name),
			bytes: archive.length,
			sha256: sha256(archive),
			download: `/skills/${skill.name}.zip`,
		});
		console.log(`packaged ${skill.name}: ${entries.length} files, ${archive.length} bytes`);
	}
	const bundle = createZip(bundleEntries);
	fs.writeFileSync(path.join(outputDir, 'kertin-skills.zip'), bundle);
	manifest.bundle = { name: 'kertin-skills.zip', bytes: bundle.length, sha256: sha256(bundle), download: '/skills/kertin-skills.zip' };
	fs.writeFileSync(path.join(outputDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
	fs.writeFileSync(path.join(outputDir, 'README.md'), install);
	console.log(`bundle: ${bundle.length} bytes`);
}

main();
