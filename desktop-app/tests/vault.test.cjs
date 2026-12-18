const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { vault, validate } = require("../main/vault.cjs");
const protection = {
  isEncryptionAvailable: () => true,
  encryptString: (s) => Buffer.from(s),
  decryptString: (b) => b.toString(),
};
test("SQLite persistence, workspace boundaries, stale writes, version retention, drafts and backup recovery", async (t) => {
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "bliz-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let v = vault(dir, protection);
  const a = v.create("Private name"),
    b = v.create("Other");
  v.draft(a.id, { name: "Private draft" });
  assert.equal(v.draft(b.id), null);
  for (let i = 1; i <= 23; i++)
    v.save(a.id, i, { ...a.data, clients: ["Private client " + i] });
  assert.throws(() => v.save(a.id, 2, a.data), /Conflict/);
  assert.equal(v.history(a.id).length, 20);
  assert.equal(v.read(a.id, 23).data.clients[0], "Private client 22");
  assert.equal(v.read(b.id).data.clients.length, 0);
  await v.rotate();
  assert.equal(fs.readdirSync(v.folder).length, 2);
  assert.deepEqual(v.restore(v.backup(a.id)), v.read(a.id).data);
  v.close();
  assert(
    !fs.readFileSync(path.join(dir, "business.sqlite")).includes("Private"),
  );
  v = vault(dir, protection);
  assert.equal(v.draft(a.id).name, "Private draft");
  assert.equal(v.read(a.id).data.clients[0], "Private client 23");
  v.close();
});
test("reject invalid imports", () => {
  assert.throws(() => validate({}));
  assert.throws(() => validate({ business: "", clients: [], invoices: [{}] }));
});
test("Electron async protection adapter, key rotation, immutable restore and legacy key", async (t) => {
  const { openVault } = require("../main/vault.cjs");
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "bliz-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const legacy = vault(dir, protection);
  const first = legacy.create("First");
  legacy.close();
  let encryptions = 0;
  const asyncProtection = {
    isAsyncEncryptionAvailable: async () => true,
    encryptStringAsync: async (text) => {
      encryptions++;
      return Buffer.from(text);
    },
    decryptStringAsync: async (buf) => ({
      result: buf.toString(),
      shouldReEncrypt: true,
    }),
  };
  await assert.rejects(
    openVault(dir, { isAsyncEncryptionAvailable: async () => false }),
  );
  const store = await openVault(dir, asyncProtection);
  try {
    assert.equal(encryptions, 1);
    const backup = await store.backup(first.id);
    const workspace = store.restoreCopy(await store.restore(backup));
    assert.notEqual(first.id, workspace.id);
    assert.deepEqual(store.read(first.id), first);
    assert.deepEqual(workspace.data, first.data);
    assert.throws(() =>
      store.restoreCopy({ ...workspace.data, Inventory: [null] }),
    );
    assert.equal(store.list().length, 2);
    await store.rotate();
    assert.equal(fs.readdirSync(store.folder).length, 2);
  } finally {
    store.close();
  }
});
test("validate itemized invoice totals, stock movements and business record IDs", () => {
  const invoice = {
    number: "1",
    business: "Example",
    client: "Walk-in",
    description: "Stock",
    issued: "2026-01-01",
    due: "2026-01-02",
    currency: "CAD",
    paid: true,
    lines: [{ description: "Stock", quantity: 2, price: 10 }],
    subtotal: 20,
    discount: 10,
    tax: 5,
    discountCents: 200,
    taxCents: 90,
    amount: 18.9,
    stockMoves: [{ sku: "A", quantity: 2 }],
  };
  const data = { business: "Example", clients: [], invoices: [invoice] };
  validate(data);
  for (const change of [
    { due: "2026-02-31" },
    { amount: 19 },
    { amount: Infinity },
    { lines: [] },
    { taxCents: 89 },
    { stockMoves: [{ sku: "A", quantity: 0 }] },
  ]) {
    assert.throws(() =>
      validate({ ...data, invoices: [{ ...invoice, ...change }] }),
    );
  }
  assert.throws(() => validate({ ...data, invoices: [invoice, invoice] }));
  const note = { id: "abc", title: "Title", details: "Text" };
  assert.throws(() => validate({ ...data, Notes: [note, note] }));
  assert.throws(() => validate({ ...data, clients: ["a", "a"] }));
  assert.throws(() => validate({ ...data, unknown: [] }));
});
