import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { charts, latestCharts } from '../src/client/content/charts';
import { LOCALES } from '../src/client/lib/locale';

describe('Charts section data', () => {
	it('shows only the latest dated batch of charts', () => {
		expect(charts).toHaveLength(5);
		expect(latestCharts.map((chart) => chart.id)).toEqual([
			'qqq-price-events',
			'qqq-return-distribution',
			'qqq-seasonality',
			'usd-cnh',
			'vix-since-2007',
		]);
		for (const chart of latestCharts) expect(chart.date).toBe('2026-12-28');
	});

	it('points at existing web-sized 2026-12-28 images with recorded dimensions', () => {
		for (const chart of latestCharts) {
			expect(chart.image).toMatch(/^\/charts\/[a-z0-9-]+-2026-12-28\.png$/);
			const file = path.join(process.cwd(), 'public', chart.image);
			expect(fs.existsSync(file)).toBe(true);
			const png = fs.readFileSync(file);
			expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
			expect(png.readUInt32BE(16)).toBe(2400);
			expect(png.readUInt32BE(20)).toBe(chart.height);
			expect(chart.width).toBe(2400);
			expect(fs.statSync(file).size).toBeLessThan(1_000_000);
		}
	});

	it('ships responsive AVIF, WebP and 1200px PNG fallbacks', () => {
		for (const chart of latestCharts) {
			const base = chart.image.replace(/\.png$/, '');
			const originalSize = fs.statSync(path.join(process.cwd(), 'public', chart.image)).size;
			for (const extension of ['avif', 'webp']) {
				for (const width of [1200, 2400]) {
					const file = path.join(process.cwd(), 'public', `${base}-${width}.${extension}`);
					expect(fs.existsSync(file), file).toBe(true);
					expect(fs.statSync(file).size).toBeLessThan(originalSize);
				}
			}
			const fallback = path.join(process.cwd(), 'public', `${base}-1200.png`);
			expect(fs.existsSync(fallback), fallback).toBe(true);
			expect(fs.statSync(fallback).size).toBeLessThan(originalSize);
		}
	});

	it('has unique ids and complete localized copy for every chart', () => {
		expect(new Set(charts.map((chart) => chart.id)).size).toBe(charts.length);
		for (const chart of charts) {
			for (const locale of LOCALES) {
				expect(chart.title[locale].trim().length).toBeGreaterThan(4);
				expect(chart.description[locale].trim().length).toBeGreaterThan(20);
				expect(chart.alt[locale].trim().length).toBeGreaterThan(30);
			}
		}
	});
});
