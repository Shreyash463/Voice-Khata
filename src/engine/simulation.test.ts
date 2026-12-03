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

  // Run full demo a SECOND time consecutively -> resets cleanly and hits 10/10 again
  sawReset = false;
  client.runFullDemo();
  await waitMs(950);
  assert.equal(sawReset, true);
  for (const item of JUDGING_CHECKLIST_ITEMS) {
    assert.equal(checklist[item.key], true, `Expected checklist item "${item.key}" on second run`);
  }

  client.endSession();
});

test('SimulationClient reset() cancels running scenario, restores seed data, preserves noise toggle, and emits zero toasts', async () => {
  const client = new SimulationClient({ timeScale: 0.01, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'mr', noiseMode: true });
  client.runScenario('S1');
  await waitMs(120);

  const countBeforeReset = events.length;
  client.reset();
  await waitMs(80);

  const postResetEvents = events.slice(countBeforeReset);
  const resetEvt = postResetEvents.find((e) => e.type === 'session_reset');
  assert.ok(resetEvt && resetEvt.type === 'session_reset');
  assert.equal(postResetEvents.some((e) => e.type === 'toast'), false);
  assert.equal(postResetEvents.some((e) => e.type === 'noise_mode_sync' && e.enabled === false), false);

  const latestLedger = [...postResetEvents].reverse().find((e) => e.type === 'ledger_update');
  assert.ok(latestLedger && latestLedger.type === 'ledger_update');
  assert.equal(latestLedger.customers.find((c) => c.id === 'sharma_ji')!.outstanding, 1450);

  const latestInv = [...postResetEvents].reverse().find((e) => e.type === 'inventory_update');
  assert.ok(latestInv && latestInv.type === 'inventory_update');
  assert.equal(latestInv.reorders.length, 0);
  assert.equal(latestInv.items.find((i) => i.id === 'sugar')!.stock, 12);

  const latestMetrics = [...postResetEvents].reverse().find((e) => e.type === 'metrics');
  assert.ok(latestMetrics && latestMetrics.type === 'metrics');
  assert.equal(latestMetrics.completed, 0);
  assert.equal(latestMetrics.actions, 0);

  client.endSession();
});

test('S2 approval differentiates voice resolution in Full Demo from manual owner click', async () => {
  const client = new SimulationClient({ timeScale: 0.008, disableSpeech: true });
  const events: VoiceClientEvent[] = [];
  client.subscribe((e) => events.push(e));

  await client.startSession({ language: 'auto', noiseMode: false });
  client.runFullDemo();
  await waitMs(950);

  const voiceResolved = events.find(
    (e) => e.type === 'approval_resolved' && e.decision === 'approve' && e.resolvedBy === 'voice'
  );
  assert.ok(voiceResolved);
  const voiceToolResult = events.find(
    (e) =>
      e.type === 'tool_result' &&
      e.result &&
      typeof e.result === 'object' &&
      (e.result as Record<string, unknown>).approved_by === 'voice'
  );
  assert.ok(voiceToolResult);

  // Reset cleanly, then test manual owner click path
  client.reset();
  events.length = 0;
  client.runScenario('S2');
  await waitMs(150);
  const req = events.find((e) => e.type === 'approval_required');
  assert.ok(req && req.type === 'approval_required');
  client.sendApprovalDecision(req.approval_id, 'approve', 'owner');
  await waitMs(150);

  const ownerResolved = events.find(
    (e) => e.type === 'approval_resolved' && e.decision === 'approve' && e.resolvedBy === 'owner'
  );
  assert.ok(ownerResolved);
  const ownerToolResult = events.find(
    (e) =>
      e.type === 'tool_result' &&
      e.result &&
      typeof e.result === 'object' &&
      (e.result as Record<string, unknown>).approved_by === 'shop_owner'
  );
  assert.ok(ownerToolResult);

  client.endSession();
});

test('LiveClient skips WebSocket on non-localhost deployed host when VITE_WS_URL is unset', async () => {
  const { LiveClient, resolveLiveWsUrl } = await import('./liveClient');
  const prevWindow = (globalThis as Record<string, unknown>).window;
  let wsConstructed = false;
  const prevWebSocket = (globalThis as Record<string, unknown>).WebSocket;

  (globalThis as Record<string, unknown>).window = { location: { hostname: 'voice-khata-chi.vercel.app' } };
  (globalThis as Record<string, unknown>).WebSocket = class {
    constructor() {
      wsConstructed = true;
    }
  };

  try {
    const resolved = resolveLiveWsUrl();
    assert.equal(resolved.url, null);
    assert.equal(resolved.requiresConfiguredBackend, true);

    const client = new LiveClient();
    const events: VoiceClientEvent[] = [];
    client.subscribe((e) => events.push(e));
    await client.startSession({ language: 'auto', noiseMode: false });

    assert.equal(wsConstructed, false);
    assert.ok(
      events.some(
        (e) => e.type === 'toast' && e.message === 'Live mode needs the backend. Using Simulation.'
      )
    );
    assert.ok(events.some((e) => e.type === 'backend_unreachable' && e.url === ''));
  } finally {
    (globalThis as Record<string, unknown>).window = prevWindow;
    (globalThis as Record<string, unknown>).WebSocket = prevWebSocket;
  }
});



