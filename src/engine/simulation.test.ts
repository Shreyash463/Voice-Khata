import test from 'node:test';
import assert from 'node:assert/strict';
import { SimulationClient } from './simulation';
import type { VoiceClientEvent } from './voiceClient';

function waitMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

test('SimulationClient S1 updates Sharma ji ledger, decrements sugar, creates ONE reorder draft, and S7 undoes it', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S1');
  await waitMs(180);

  const correction = events.find((e) => e.type === 'correction');
  assert.ok(correction && correction.from === '5 kg' && correction.to === '3 kg');

  const ledgerUpdates = events.filter((e) => e.type === 'ledger_update');
  const latestLedger = ledgerUpdates[ledgerUpdates.length - 1];
  assert.ok(latestLedger && latestLedger.type === 'ledger_update');
  const sharma = latestLedger.customers.find((c) => c.id === 'sharma_ji')!;
  assert.equal(sharma.outstanding, 1588);

  const invUpdates = events.filter((e) => e.type === 'inventory_update');
  const latestInv = invUpdates[invUpdates.length - 1];
  assert.ok(latestInv && latestInv.type === 'inventory_update');
  const sugar = latestInv.items.find((i) => i.id === 'sugar')!;
  assert.equal(sugar.stock, 9);
  assert.equal(latestInv.reorders.length, 1);
  assert.equal(latestInv.reorders[0].qty, 20);

  // Run S3 (Marathi) -> Patil kaka +92, sugar drops to 7, STILL only ONE sugar reorder draft
  client.runScenario('S3');
  await waitMs(180);
  const invAfterS3 = events.filter((e) => e.type === 'inventory_update');
  const lastInvS3 = invAfterS3[invAfterS3.length - 1];
  assert.ok(lastInvS3 && lastInvS3.type === 'inventory_update');
  assert.equal(lastInvS3.reorders.filter((r) => r.itemId === 'sugar').length, 1);

  // Run S7 (Undo) -> reverses Patil kaka entry back to 800 and sugar back to 9
  client.runScenario('S7');
  await waitMs(120);
  const ledgerAfterUndo = events.filter((e) => e.type === 'ledger_update');
  const lastLedgerUndo = ledgerAfterUndo[ledgerAfterUndo.length - 1];
  assert.ok(lastLedgerUndo && lastLedgerUndo.type === 'ledger_update');
  const patil = lastLedgerUndo.customers.find((c) => c.id === 'patil_kaka')!;
  assert.equal(patil.outstanding, 800);

  client.endSession();
});

test('SimulationClient S2 triggers over-limit approval and commits on approve', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S2');
  await waitMs(150);

  const approvalReq = events.find((e) => e.type === 'approval_required');
  assert.ok(approvalReq && approvalReq.type === 'approval_required');
  assert.equal(approvalReq.customer, 'Rahul bhaiya');
  assert.equal(approvalReq.amount, 280);

  client.sendApprovalDecision(approvalReq.approval_id, 'approve');
  await waitMs(150);

  const ledgerUpdates = events.filter((e) => e.type === 'ledger_update');
  const lastLedger = ledgerUpdates[ledgerUpdates.length - 1];
  assert.ok(lastLedger && lastLedger.type === 'ledger_update');
  const rahul = lastLedger.customers.find((c) => c.id === 'rahul_bhaiya')!;
  assert.equal(rahul.outstanding, 1200);

  client.endSession();
});

test('SimulationClient S4 auto-enables noise mode, catches low confidence, clarifies, and writes', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S4');
  await waitMs(220);

  assert.ok(events.some((e) => e.type === 'noise_mode_sync' && e.enabled === true));
  assert.ok(events.some((e) => e.type === 'exception' && e.kind === 'low_confidence'));

  const ledgerUpdates = events.filter((e) => e.type === 'ledger_update');
  const lastLedger = ledgerUpdates[ledgerUpdates.length - 1];
  assert.ok(lastLedger && lastLedger.type === 'ledger_update');
  const anita = lastLedger.customers.find((c) => c.id === 'anita_tai')!;
  assert.equal(anita.outstanding, 376);

  client.endSession();
});

test('SimulationClient enforces duplicate guard when S1 is run twice within 120s', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S1');
  await waitMs(220);

  const ledgerAfterFirst = events.filter((e) => e.type === 'ledger_update');
  const firstLatest = ledgerAfterFirst[ledgerAfterFirst.length - 1];
  assert.ok(firstLatest && firstLatest.type === 'ledger_update');
  assert.equal(firstLatest.customers.find((c) => c.id === 'sharma_ji')!.outstanding, 1588);

  // Run S1 a second time immediately -> must flag duplicate and NOT write again
  client.runScenario('S1');
  await waitMs(220);

  assert.ok(events.some((e) => e.type === 'exception' && e.kind === 'duplicate'));
  const ledgerAfterSecond = events.filter((e) => e.type === 'ledger_update');
  const secondLatest = ledgerAfterSecond[ledgerAfterSecond.length - 1];
  assert.ok(secondLatest && secondLatest.type === 'ledger_update');
  assert.equal(secondLatest.customers.find((c) => c.id === 'sharma_ji')!.outstanding, 1588);

  client.endSession();
});

test('SimulationClient S5 is self-contained standalone and flags duplicate without double-write', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S5');
  await waitMs(220);

  assert.ok(events.some((e) => e.type === 'exception' && e.kind === 'duplicate'));
  const ledgerUpdates = events.filter((e) => e.type === 'ledger_update');
  const lastLedger = ledgerUpdates[ledgerUpdates.length - 1];
  assert.ok(lastLedger && lastLedger.type === 'ledger_update');
  // Prior entry seeded once (+138 = 1588), repeated attempt NOT written
  assert.equal(lastLedger.customers.find((c) => c.id === 'sharma_ji')!.outstanding, 1588);

  client.endSession();
});

test('Starting another scenario while approval is pending auto-rejects cleanly', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runScenario('S2');
  await waitMs(180);

  assert.ok(events.some((e) => e.type === 'approval_required'));
  client.runScenario('S6');
  await waitMs(200);

  assert.ok(
    events.some(
      (e) => e.type === 'approval_resolved' && e.decision === 'reject' && e.resolvedBy === 'auto'
    )
  );
  client.endSession();
});

test('runFullDemo resets cleanly and lights up all 10 judging checklist chips', async () => {
  const { applyEventToChecklist, createEmptyChecklist, JUDGING_CHECKLIST_ITEMS } = await import('./rules');
  const client = new SimulationClient({ timeScale: 0.008, disableSpeech: true });
  let checklist = createEmptyChecklist();
  let toolCount = 0;
  let sawReset = false;

  client.subscribe((e) => {
    if (e.type === 'session_reset') {
      sawReset = true;
      checklist = createEmptyChecklist();
      toolCount = 0;
      return;
    }
    if (e.type === 'tool_call') toolCount += 1;
    checklist = applyEventToChecklist(checklist, e, toolCount);
  });

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runFullDemo();
  await waitMs(950);

  assert.equal(sawReset, true);
  for (const item of JUDGING_CHECKLIST_ITEMS) {
    assert.equal(checklist[item.key], true, `Expected checklist item "${item.key}" to be lit`);
  }

  client.endSession();
});

