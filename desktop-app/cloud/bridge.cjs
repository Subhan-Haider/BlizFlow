const { createHash } = require("node:crypto");
const URL = "https://blizflow.subhanh.com/desktop-sync";
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const idFor = (kind, key) =>
  "desktop-" +
  createHash("sha256")
    .update(JSON.stringify([kind, key]))
    .digest("hex");
const kinds = ["clients", "invoices"];
function project(kind, x) {
  const fields =
    kind === "clients"
      ? ["name", "email", "phone"]
      : [
          "number",
          "client",
          "business",
          "issued",
          "due",
          "currency",
          "description",
          "amount",
          "paid",
        ];
  return Object.fromEntries(fields.map((f) => [f, x[f]]));
}
function valid(kind, x) {
  const fields = project(kind, x);
  return Object.entries(fields).every(([k, v]) =>
    k === "amount"
      ? Number.isFinite(v) && v > 0
      : k === "paid"
        ? typeof v === "boolean"
        : typeof v === "string" && v.length <= 5000,
  );
}
function plan(workspace, uid, remote) {
  const db = workspace.data;
  const previous = db.cloudBaseline || [];
  if (previous.some((x) => x.uid !== uid))
    throw Error("This business is linked to a different account.");
  const changes = [],
    conflicts = [],
    baseline = [{ uid }],
    out = { ...db };
  for (const kind of kinds) {
    const client = kind === "clients",
      key = (x) => (client ? x.name : x.number);
    const local = client
      ? db.clients.map((name) => {
          const contact = db.contacts?.find((x) => x.client === name);
          return {
            name,
            email: contact?.email || "",
            phone: contact?.phone || "",
          };
        })
      : db.invoices;
    const rows = remote[kind];
    const group = new Map();
    for (const row of rows) {
      if (!row || typeof row.id !== "string" || !row.id || row.id.includes("/"))
        throw Error("Invalid remote identifier");
      if (!group.has(row.key)) group.set(row.key, []);
      group.get(row.key).push(row);
    }
    const known = new Map(
      previous.filter((x) => x.kind === kind).map((x) => [key(x.value), x]),
    );
    const here = new Map(local.map((x) => [key(x), x]));
    if (here.size !== local.length) throw Error("Duplicate local business key");
    const originalKeys = new Map([...known].map(([k, v]) => [v.id, k]));
    const merged = [];
    for (const k of new Set([
      ...here.keys(),
      ...group.keys(),
      ...known.keys(),
    ])) {
      const matches = group.get(k) || [],
        row = matches[0],
        base = known.get(k),
        original = here.get(k);
      const ours = original && project(kind, original),
        theirs = row?.value && project(kind, row.value);
      const conflict = (reason) => {
        conflicts.push(kind + " · " + String(k).slice(0, 80) + " · " + reason);
        if (original) merged.push(original);
        if (base) baseline.push(base);
      };
      if(!client && (original?.orderId||original?.stockMoves?.length)&&theirs&&!equal({...ours,paid:theirs.paid},theirs)){
        conflict("inventory-linked invoices are managed on this device")
        continue
      }
      if(!client && original?.lines && (original.lines.length!==1 || original.lines[0].quantity!==1 || original.taxCents || original.discountCents ||
          (theirs && !equal({...ours,paid:theirs.paid},theirs)))) {
        conflict("itemized, taxed, discounted or changed invoice");
        continue;
      }
      if (
        !k ||
        matches.length > 1 ||
        (row && originalKeys.has(row.id) && originalKeys.get(row.id) !== k) ||
        (row && (!theirs || !valid(kind, theirs) || key(theirs) !== k)) ||
        (ours && !valid(kind, ours))
      ) {
        conflict("unsupported or ambiguous record");
        continue;
      }
      if (base && (!ours || !theirs || row.id !== base.id)) {
        conflict("deleted, renamed or replaced");
        continue;
      }
      if (!base && ours && theirs && !equal(ours, theirs)) {
        conflict("different records share an identifier");
        continue;
      }
      const changedHere = base && !equal(base.value, ours),
        changedThere = base && !equal(base.value, theirs);
      if (changedHere && changedThere && !equal(ours, theirs)) {
        conflict("edited on both sides");
        continue;
      }
      const value = changedHere ? ours : theirs || ours;
      if (
        !client &&
        row &&
        !equal(value, theirs) &&
        !equal({ ...value, paid: theirs.paid }, theirs)
      ) {
        conflict("edit itemized invoices in the online account");
        continue;
      }
      const id = row?.id || idFor(kind, k);
      if (!equal(value, theirs))
        changes.push({ kind, id, value, expected: theirs || null });
      merged.push({ ...original, ...value });
      baseline.push({ uid, kind, id, value });
    }
    if (client) {
      out.clients = merged.map((x) => x.name);
      out.contacts = merged.map((x) => ({
        ...(db.contacts || []).find((c) => c.client === x.name),
        client: x.name,
        email: x.email,
        phone: x.phone,
      }));
    } else out.invoices = merged;
  }
  out.cloudBaseline = baseline;
  return { data: out, changes, conflicts };
}
async function sync(wc, workspace, confirm) {
  async function call(method, input = null) {
    if (wc.isDestroyed() || wc.getURL() !== URL)
      throw Error("Sign in and open the desktop connector.");
    const script =
      "location.href === " +
      JSON.stringify(URL) +
      " && window.blizFlowSync?." +
      method +
      "(" +
      JSON.stringify(input) +
      ")";
    let result = await wc.executeJavaScript(script);
    for (let i = 0; method === "identity" && !result && i < 40; i++) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (wc.isDestroyed() || wc.getURL() !== URL)
        throw Error("Sign in and open the desktop connector.");
      result = await wc.executeJavaScript(script);
    }
    if (wc.isDestroyed() || wc.getURL() !== URL || !result)
      throw Error(
        "Desktop connector unavailable. Check sign-in and connector deployment.",
      );
    return result;
  }
  const { uid, email } = await call("identity");
  if (!uid || typeof uid !== "string") throw Error("Invalid account");
  if (!(await confirm({ uid, email }))) throw Error("Sync cancelled");
  const remote = await call("read", uid);
  const { changes, data, conflicts } = plan(workspace, uid, remote);
  if (changes.length > 200)
    throw Error("More than 200 pending changes. Nothing uploaded.");
  require("../main/vault.cjs").validate(data);
  if (changes.length) await call("commit", { uid, changes });
  return { data, conflicts };
}
module.exports = { sync, plan, URL };
