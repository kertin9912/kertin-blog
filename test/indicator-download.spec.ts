import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const indicatorPath = path.join(process.cwd(), 'public', 'indicators', 'kertin-ma-v2.0-statistical-corridor.pine');

describe('TradingView indicator download', () => {
	it('publishes the complete Pine Script v6 KERTIN MA indicator', () => {
		const source = fs.readFileSync(indicatorPath, 'utf8');
		expect(Buffer.byteLength(source)).toBe(6306);
		expect(source).toContain('//@version=6');
		expect(source).toContain('indicator("KERTIN MA v2.0 | Statistical Corridor", shorttitle="MA 5/10/20/50 · SMA 100/200/500/1000", overlay=true)');
		for (const length of [5, 10, 20, 50]) expect(source).toContain(`ta.ema(close, ${length})`);
		for (const length of [100, 200, 500, 1000]) expect(source).toContain(`ta.sma(close, ${length})`);
		expect(source).toContain('options=["Regression Residual", "Classic SMA"]');
		expect(source).toContain('ta.linreg(close, len, 0)');
		expect(source).toContain('request.security(');
		expect(source).toContain('lookahead=barmerge.lookahead_off');
		expect(source).toContain('Upper +2σ');
		expect(source).toContain('Lower -3σ');
		expect(source).toContain('Corridor Z-Score');
	});

	it('forces a direct .pine download through the static header rules', () => {
		const headers = fs.readFileSync(path.join(process.cwd(), 'public', '_headers'), 'utf8');
		expect(headers).toContain('/indicators/kertin-ma-v2.0-statistical-corridor.pine');
		expect(headers).toContain('Content-Type: text/plain; charset=utf-8');
		expect(headers).toContain('Content-Disposition: attachment; filename="KERTIN MA v2.0 - Statistical Corridor.pine"');
	});
});
