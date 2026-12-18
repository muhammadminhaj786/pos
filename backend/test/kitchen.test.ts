import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

type Ticket = { orderId: string; number: number; paid: boolean; lines: { id: string; status: string }[] };

test('kitchen screen: tickets oldest first, dish ready, whole ticket ready, undo, waiter picks up', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const kitchen = await loginAs(app, 'Kitchen');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const table = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 3, lines: [{ menuItemId: biryani.id, quantity: 1 }, { menuItemId: biryani.id, quantity: 2, note: 'less spicy' }], send: true })).body;
  // Takeaway is paid first and cooked after: still on the kitchen screen.
  const takeaway = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true })).body;
  await post(app, sara, `/orders/${takeaway.id}/pay`, { method: 'cash', received: 450 });
  // Not sent yet: the kitchen does not see it.
  await post(app, ali, '/orders', { type: 'dine_in', tableNo: 9, lines: [{ menuItemId: biryani.id, quantity: 1 }] });

  assert.equal((await get(app, ali, '/kitchen/tickets')).status, 403);
  let board = (await get(app, kitchen, '/kitchen/tickets')).body as { cooking: Ticket[]; ready: Ticket[] };
  assert.deepEqual(board.cooking.map((x) => x.orderId), [table.id, takeaway.id]);
  assert.equal(board.cooking[1]!.paid, true);

  const [first, second] = table.lines as { id: string }[];
  assert.equal((await post(app, ali, `/orders/${table.id}/lines/${first!.id}/ready`, { ready: true })).status, 403);
  const one = await post(app, kitchen, `/orders/${table.id}/lines/${first!.id}/ready`, { ready: true });
  assert.equal(one.body.lines[0].status, 'ready');
  assert.ok(one.body.lines[0].readyAt);

  // Tables screen: one dish waiting for the waiter.
  const t3 = ((await get(app, ali, '/tables')).body as { no: number; readyCount: number }[]).find((x) => x.no === 3)!;
  assert.equal(t3.readyCount, 1);

  await post(app, kitchen, `/orders/${takeaway.id}/ready`);
  board = (await get(app, kitchen, '/kitchen/tickets')).body;
  assert.deepEqual(board.cooking.map((x) => x.orderId), [table.id]);
  assert.deepEqual(board.ready.map((x) => x.orderId), [takeaway.id]);
  assert.equal((await post(app, kitchen, `/orders/${takeaway.id}/ready`)).body.error.code, 'NOTHING_TO_COOK');

  // Wrong tap: back to cooking.
  await post(app, kitchen, `/orders/${table.id}/lines/${second!.id}/ready`, { ready: true });
  await post(app, kitchen, `/orders/${table.id}/lines/${second!.id}/ready`, { ready: false });
  board = (await get(app, kitchen, '/kitchen/tickets')).body;
  assert.ok(board.cooking.some((x) => x.orderId === table.id));

  await post(app, ali, `/orders/${table.id}/picked-up`);
  const after = ((await get(app, ali, '/tables')).body as { no: number; readyCount: number }[]).find((x) => x.no === 3)!;
  assert.equal(after.readyCount, 0);
});
