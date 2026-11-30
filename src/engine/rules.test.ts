import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReorderQty,
  calculateRoiMetrics,
  checkCreditLimit,
  checkStock,
  computeLatencyStats,
  isDuplicateEntry,
  isLowConfidence,
  matchScenarioFromText,
} from './rules';
import { createSeedCustomers, createSeedInventory, type LedgerEntry } from './seed';

test('checkCreditLimit allows within-limit and rejects over-limit with reason', () => {
  const customers = createSeedCustomers();
  const sharma = customers.find((c) => c.id === 'sharma_ji')!;
  const rahul = customers.find((c) => c.id === 'rahul_bhaiya')!;

  const ok = checkCreditLimit(sharma, 138);
  assert.equal(ok.allowed, true);
  assert.equal(ok.newOutstanding, 1588);
  assert.equal(ok.excess, 0);

  const over = checkCreditLimit(rahul, 280);
  assert.equal(over.allowed, false);
  assert.equal(over.newOutstanding, 1200);
  assert.equal(over.excess, 200);
  assert.ok(over.reason?.includes('1,000'));
});

test('checkStock and calculateReorderQty enforce threshold and min 20', () => {
  const sugar = createSeedInventory().find((i) => i.id === 'sugar')!;
  const res = checkStock(sugar, 3);
  assert.equal(res.available, true);
  assert.equal(res.remainingAfterSale, 9);
  assert.equal(res.triggersReorder, true);
  assert.equal(res.suggestedReorderQty, 20);

  assert.equal(calculateReorderQty(15), 30);
  assert.equal(calculateReorderQty(3), 20);
});

test('isDuplicateEntry flags matching customer+item+qty within 120s window', () => {
  const now = 1_000_000;
  const entries: LedgerEntry[] = [
    {
      id: 'e1',
      timestamp: now - 30_000,
      customerId: 'sharma_ji',
      customerName: 'Sharma ji',
      itemId: 'sugar',
      itemName: 'Sugar',
      qty: 3,
      unit: 'kg',
      amount: 138,
      type: 'udhaar',
      status: 'confirmed',
    },
  ];
  assert.ok(isDuplicateEntry(entries, 'sharma_ji', 'sugar', 3, now));
  assert.equal(isDuplicateEntry(entries, 'sharma_ji', 'sugar', 5, now), null);
  assert.equal(isDuplicateEntry(entries, 'sharma_ji', 'sugar', 3, now + 200_000), null);
});

test('isLowConfidence enforces 60% threshold', () => {
  assert.equal(isLowConfidence(0.41), true);
  assert.equal(isLowConfidence(0.59), true);
  assert.equal(isLowConfidence(0.6), false);
  assert.equal(isLowConfidence(0.94), false);
});

test('computeLatencyStats computes last, avg, p50, and p95 accurately', () => {
  assert.deepEqual(computeLatencyStats([]), { last: null, avg: null, p50: null, p95: null });
  const stats = computeLatencyStats([500, 600, 700, 800, 1200]);
  assert.equal(stats.last, 1200);
  assert.equal(stats.avg, 760);
  assert.equal(stats.p50, 700);
  assert.equal(stats.p95, 1200);
});

test('calculateRoiMetrics computes monthly savings and conditional Gemini cost', () => {
  const noPrice = calculateRoiMetrics({
    entriesPerDay: 80,
    manualSecondsPerEntry: 45,
    voiceSecondsPerEntry: 8,
    hourlyValueInr: 150,
    ratePerMinInr: null,
  });
  assert.equal(noPrice.secondsSavedPerEntry, 37);
  // 80 * 30 * 37 / 3600 = 24.666... hours
  assert.ok(Math.abs(noPrice.hoursSavedPerMonth - 24.6667) < 0.01);
  assert.equal(noPrice.costPerTransactionInr, null);
  assert.equal(noPrice.paybackDays, null);
  assert.equal(noPrice.scaleHours.oneShop, 25);

  const withPrice = calculateRoiMetrics({
    entriesPerDay: 80,
    manualSecondsPerEntry: 45,
    voiceSecondsPerEntry: 8,
    hourlyValueInr: 150,
    ratePerMinInr: 3,
  });
  // (8 + 6) / 60 * 3 = 0.7 INR/tx
  assert.ok(withPrice.costPerTransactionInr !== null && Math.abs(withPrice.costPerTransactionInr - 0.7) < 0.001);
  assert.ok(withPrice.paybackDays !== null && withPrice.paybackDays > 0);
});

test('matchScenarioFromText routes approval commands and domain intents', () => {
  assert.deepEqual(matchScenarioFromText('haan approve', true), { kind: 'approve' });
  assert.deepEqual(matchScenarioFromText('nahi cancel', true), { kind: 'reject' });
  assert.deepEqual(matchScenarioFromText('पाटील काकांना साखर', false), { kind: 'scenario', scenarioId: 'S3' });
  assert.deepEqual(matchScenarioFromText('last entry undo kar do', false), { kind: 'scenario', scenarioId: 'S7' });
  assert.deepEqual(matchScenarioFromText('random gibberish xyz', false), { kind: 'help' });
});
