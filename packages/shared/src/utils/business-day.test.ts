import { test } from 'node:test';
import assert from 'node:assert/strict';
import { businessDate, businessDayRange, datesBetween } from './business-day.ts';

const PK = 'Asia/Karachi'; // UTC+5, no daylight saving

test('late-night sales count to the day before', () => {
  // 1 AM Karachi on the 19th = 20:00 UTC on the 18th
  assert.equal(businessDate(new Date('2026-12-18T20:00:00Z'), PK, 6), '2026-12-18');
  // 7 AM Karachi on the 19th
  assert.equal(businessDate(new Date('2026-12-19T02:00:00Z'), PK, 6), '2026-12-19');
  assert.equal(businessDate(new Date('2026-12-18T20:00:00Z'), PK, 0), '2026-12-19');
});

test('a business day runs from the start hour to the next start hour', () => {
  const { from, to } = businessDayRange('2026-12-18', PK, 6);
  assert.equal(from.toISOString(), '2026-12-18T01:00:00.000Z');
  assert.equal(to.toISOString(), '2026-12-19T01:00:00.000Z');
});

test('daylight saving: the day is 23 hours in spring', () => {
  const { from, to } = businessDayRange('2026-03-08', 'America/New_York', 0);
  assert.equal(from.toISOString(), '2026-03-08T05:00:00.000Z');
  assert.equal(to.toISOString(), '2026-03-09T04:00:00.000Z');
});

test('dates between, across a month end', () => {
  assert.deepEqual(datesBetween('2026-11-29', '2026-12-02'), ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
});
