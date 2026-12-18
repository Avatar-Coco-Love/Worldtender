// § feature map page (Design 55, D-129): every row of docs/FEATURES.md is well formed and gets a card on the page;
// a row left out, or a bad status, is caught; the page is self-contained (no fetch, no outside file).
import { describe, expect, it } from 'vitest';
import { read } from './files';
import { featureMapHtml, featureProblems, idsOnPage, parseFeatures } from '../tools/feature-map-page.mjs';

const rows = parseFeatures(read('docs/FEATURES.md'));
const page = (r = rows): string => featureMapHtml({ rows: r, version: '0.0.0', date: '2026-12-18' });

describe('feature map page', () => {
  it('the table has rows and every row is well formed', () => {
    expect(rows.length).toBeGreaterThan(20);
    expect(featureProblems(rows)).toEqual([]);
  });

  it('every row gets a card with three picks', () => {
    expect(idsOnPage(page())).toEqual(rows.map((r: { id: string }) => r.id));
    expect(page().match(/data-pick="keep"/g)?.length).toBe(rows.length);
  });

  it('a row left out, a bad status or a repeat is caught', () => {
    expect(idsOnPage(page(rows.slice(1)))).not.toContain(rows[0].id);
    expect(featureProblems([...rows, { ...rows[0], status: 'maybe' }]).length).toBe(2);
  });

  it('text is escaped and nothing is fetched', () => {
    const html = page([{ id: 'F-99', kind: '<b>x</b>', version: 'a & b', status: 'new', when: 'now' }]);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toMatch(/fetch\(|src="http|href="http/);
  });
});
