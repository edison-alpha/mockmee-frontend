import assert from "node:assert/strict";
import test from "node:test";

test("paid checkout persists the exact result in one write and survives reload", async () => {
  const writes = [];
  globalThis.window = { localStorage: {
    getItem: () => writes.at(-1),
    setItem: (_, data) => writes.push(data),
  } };
  const saved = () => JSON.parse(writes.at(-1));
  const store = await import("../lib/app/store.ts");
  store.hydrate();
  const { actions } = store;
  actions.addReceipt({ id: 11 });
  actions.startCheckout({ kind: "evidence" }, { id: "a", status: "waiting" });
  assert.equal(actions.confirmCheckout("a", 0.02, 1), true);
  const before = writes.length;
  const result = { id: 17, accessKey: "private", ownerToken: "owner", pendingNotary: true };
  actions.finishCheckout("a", result);
  assert.equal(writes.length, before + 1);
  assert.equal(saved().payment, null);
  assert.equal(saved().draft, null);
  const reload = await import("../lib/app/store.ts?reload");
  reload.hydrate();
  reload.actions.addReceipt({ id: 23 });
  assert.equal(saved().completedReceiptId, 17);
  assert.deepEqual(saved().receipts.find(r => r.id === saved().completedReceiptId), result);
  reload.actions.startCheckout(null, { id: "b", status: "waiting" });
  assert.equal(reload.actions.confirmCheckout("a", 0.02, 1), false);
  reload.actions.finishCheckout("a", result);
  assert.equal(saved().payment.id, "b");
  assert.equal(saved().completedReceiptId, null);
  reload.actions.finishCheckout("b", { id: 24 });
  assert.equal(saved().completedReceiptId, 24);
  reload.actions.clearAll();
  assert.equal(saved().completedReceiptId, null);
  delete globalThis.window;
});
