const { test } = require("node:test");
const assert = require("node:assert/strict");
const { plan, sync, URL } = require("../cloud/bridge.cjs");
const first = {
  data: {
    business: "Studio",
    clients: ["M"],
    contacts: [{ client: "M", email: "a", phone: "1" }],
    invoices: [
      {
        business: "Studio",
        number: "001",
        issued: "2026-01-01",
        due: "2026-01-02",
        client: "M",
        description: "test",
        currency: "CAD",
        amount: 30,
        paid: false,
      },
    ],
    Notes: [{ title: "Private" }],
  },
};
const empty = { clients: [], invoices: [] };
const seed = plan(first, "user", empty);
function remote() {
  const [a, b] = seed.changes;
  return {
    clients: [{ id: a.id, key: "M", value: { ...a.value } }],
    invoices: [{ id: b.id, key: "001", value: { ...b.value } }],
  };
}
test("stable create IDs and idempotent recovery without uploading private fields", () => {
  assert.deepEqual(plan(first, "user", empty), seed);
  assert.equal(JSON.stringify(seed.changes).includes("Private"), false);
  assert.equal(plan(first, "user", remote()).changes.length, 0);
  assert.throws(() => plan(seed, "other", empty));
});
test("independent incoming and outgoing edits preserve unrelated records", () => {
  const cloud = remote();
  cloud.invoices[0].value.paid = true;
  const state = structuredClone(seed);
  state.data.contacts[0].phone = "2";
  const result = plan(state, "user", cloud);
  assert.equal(result.data.invoices[0].paid, true);
  assert.equal(result.changes[0].value.phone, "2");
  assert.deepEqual(result.data.Notes, first.data.Notes);
});
test("concurrent edits and remote deletions remain conflicts", () => {
  const cloud = remote();
  cloud.clients[0].value.email = "b";
  cloud.invoices = [];
  const state = structuredClone(seed);
  state.data.contacts[0].email = "c";
  const result = plan(state, "user", cloud);
  assert.equal(result.conflicts.length, 2);
  assert.deepEqual(result.changes, []);
  assert.deepEqual(result.data.contacts, state.data.contacts);
});
test("navigation before confirmation prevents data transfer", async () => {
  let current = URL,
    calls = 0;
  const wc = {
    isDestroyed: () => false,
    getURL: () => current,
    executeJavaScript: async () => {
      calls++;
      return { uid: "user" };
    },
  };
  await assert.rejects(
    sync(wc, first, async () => {
      current = "about:blank";
      return true;
    }),
  );
  assert.equal(calls, 1);
});
test("renaming a record on the website cannot duplicate it on desktop", () => {
  const cloud = remote();
  cloud.clients[0].key = cloud.clients[0].value.name = "updated";
  const result = plan(seed, "user", cloud);
  assert.equal(result.changes.length, 0);
  assert.deepEqual(result.data.clients, ["M"]);
  assert.ok(result.conflicts.length);
});
test('A remote edit cannot rewrite a fulfilled order amount, but payment updates remain compatible',()=>{
 const linked=structuredClone(seed)
 linked.data.invoices[0].orderId='order-id'
 const elsewhere=remote()
 elsewhere.invoices[0].value.amount=75
 const result=plan(linked,'user',elsewhere)
 assert.equal(result.data.invoices[0].amount,30)
 assert.equal(result.conflicts.length,1)
 const payment=remote()
 payment.invoices[0].value.paid=true
 assert.equal(plan(linked,'user',payment).data.invoices[0].paid,true)
})
