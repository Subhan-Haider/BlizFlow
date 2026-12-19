const { DatabaseSync } = require("node:sqlite");
const {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  randomUUID,
} = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

function seal(key, text, context) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  return Buffer.concat([
    iv,
    cipher.update(text, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
}
function unseal(key, bytes, context) {
  const buf = Buffer.from(bytes);
  const cipher = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(buf.subarray(-16));
  return (
    cipher.update(buf.subarray(12, -16), undefined, "utf8") +
    cipher.final("utf8")
  );
}

const fields = {
  Deals: "title client stage due",
  Orders: "title client stage due",
  Suppliers: "title contact email",
  Employees: "title department email",
  Accounting: "title date debit credit",
  Quotes: "client description due",
  Inventory: "title sku",
  Expenses: "title category date",
  Projects: "title client due stage",
  Tasks: "title project due stage",
  Notes: "title details",
  HeldSales: "title",
};
const str = (s) => typeof s === "string" && s.length <= 5000;
const filled = (s) => str(s) && !!s.trim();
const positive = (n) =>
  Number.isFinite(n) && n > 0 && Number.isSafeInteger(Math.round(n * 100));
const integer = (n) => Number.isSafeInteger(n) && n >= 0;
const date = (s) =>
  str(s) &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
function ensure(condition, message = "Invalid business data") {
  if (!condition) throw Error(message);
}
function unique(rows, field) {
  ensure(
    Array.isArray(rows) &&
      new Set(rows.map((row) => (field ? row?.[field] : row))).size ===
        rows.length,
    "Invalid or duplicate record",
  );
}
function validateInvoice(i) {
  ensure(
    i &&
      [i.client, i.business, i.description].every(str) &&
      filled(i.number) &&
      date(i.issued) &&
      date(i.due) &&
      filled(i.currency) &&
      positive(i.amount) &&
      typeof i.paid === "boolean",
    "Invalid invoice",
  );
  if(i.cashCents!==undefined)
    ensure(filled(i.saleId)&&integer(i.cashCents)&&i.cashCents>=Math.round(i.amount*100),"Invalid cash received")
  if (i.stockMoves !== undefined) {
    unique(i.stockMoves, "sku");
    ensure(
      i.stockMoves.every(
        (m) => m && filled(m.sku) && integer(m.quantity) && m.quantity > 0,
      ),
      "Invalid stock movement",
    );
  }
  if (i.lines === undefined) return;
  ensure(
    Array.isArray(i.lines) &&
      i.lines.length > 0 &&
      i.lines.length <= 1000 &&
      i.lines.every(
        (l) =>
          l &&
          filled(l.description) &&
          integer(l.quantity) &&
          l.quantity > 0 &&
          positive(l.price),
      ),
    "Invalid invoice lines",
  );
  if(i.lines.some(line=>line.sku!==undefined)){
    const expected=new Map()
    for(const line of i.lines)if(line.sku!==undefined){
      ensure(filled(line.sku),'Invalid invoice SKU')
      expected.set(line.sku,(expected.get(line.sku)||0)+line.quantity)
    }
    ensure(i.stockMoves?.length===expected.size&&i.stockMoves.every(m=>expected.get(m.sku)===m.quantity),'Invoice stock movements do not match items')
  }
  const subtotal = i.lines.reduce(
    (n, l) => n + Math.round(l.price * 100) * l.quantity,
    0,
  );
  const { discount = 0, tax = 0 } = i;
  ensure(
    Number.isSafeInteger(subtotal) &&
      Number.isFinite(discount) &&
      discount >= 0 &&
      discount < 100 &&
      Number.isFinite(tax) &&
      tax >= 0 &&
      tax <= 100,
  );
  const discountCents = Math.round(
    (subtotal * Math.round(discount * 100)) / 10000,
  );
  const taxCents = Math.round(
    ((subtotal - discountCents) * Math.round(tax * 100)) / 10000,
  );
  ensure(
    i.subtotal === subtotal / 100 &&
      i.discountCents === discountCents &&
      i.taxCents === taxCents &&
      i.amount === (subtotal - discountCents + taxCents) / 100,
    "Invoice totals do not match line items",
  );
}
function validate(d) {
  ensure(
    d && str(d.business) && Array.isArray(d.clients) && d.clients.every(filled),
  );
  const catalog=new Map((Array.isArray(d.Inventory)?d.Inventory:[]).map(p=>[p?.sku,p]))
  unique(d.clients);
  unique(d.invoices, "number");
  d.invoices.forEach(validateInvoice);
  const sales = d.invoices.filter((i) => i.saleId !== undefined);
  ensure(sales.every((s) => filled(s.saleId)));
  unique(sales, "saleId");
  for (const [name, v] of Object.entries(d)) {
    if (["business", "clients", "invoices"].includes(name)) continue;
    if (name === "note") {
      ensure(str(v));
      continue;
    }
    if (name === "contacts") {
      unique(v, "client");
      ensure(
        v.every((c) => c && filled(c.client) && str(c.email) && str(c.phone)),
      );
      continue;
    }
    if (name === "cloudBaseline") {
      ensure(
        Array.isArray(v) &&
          v.every(
            (row) =>
              row &&
              filled(row.uid) &&
              row.uid === v[0].uid &&
              (!row.kind ||
                (["clients", "invoices"].includes(row.kind) &&
                  filled(row.id) &&
                  row.value &&
                  filled(
                    row.kind === "clients" ? row.value.name : row.value.number,
                  ))),
          ),
      );
      continue;
    }
    ensure(Object.hasOwn(fields, name), "Invalid collection");
    unique(v, "id");
    if (name === "Inventory") unique(v, "sku");
    for (const row of v) {
      ensure(
        row &&
          filled(row.id) &&
          fields[name]
            .split(" ")
            .every((k) =>
              ["date", "due"].includes(k) ? date(row[k]) : filled(row[k]),
            ),
        "Invalid " + name + " record",
      );
      if (
        [
          "Inventory",
          "Expenses",
          "Deals",
          "Orders",
          "Quotes",
          "Accounting",
        ].includes(name)
      )
        ensure(positive(row.amount) && filled(row.currency));
      if(name==='Orders'&&row.invoiceNumber!==undefined){
        ensure(['Shipped','Completed'].includes(row.stage)&&d.invoices.some(i=>i.number===row.invoiceNumber&&i.orderId===row.id&&i.amount===row.amount&&i.currency===row.currency),'Invalid order invoice')
      }
      if(name==="HeldSales"){
        unique(row.items,"sku")
        ensure(row.items.length>0&&row.items.length<=20&&row.items.every(line=>
          filled(line.sku)&&catalog.get(line.sku)?.id===line.productId&&integer(line.quantity)&&line.quantity>0
        ),"Invalid held sale")
      }
      if (["Orders","Expenses","Quotes","Deals"].includes(name)&&row.sku!==undefined){
        ensure(filled(row.sku)&&integer(row.quantity)&&row.quantity>0&&catalog.get(row.sku)?.currency===row.currency,"Invalid product link")
      }
      if (name === "Inventory")
        ensure(integer(row.stock) && integer(row.threshold));
    }
  }
  const text = JSON.stringify(d, (k, v) => {
    ensure(
      !["__proto__", "constructor", "prototype"].includes(k) &&
        !(typeof v === "number" && !Number.isFinite(v)),
    );
    return v;
  });
  if (text.length > 16000000)
    throw Error("Workspace size limit reached. Export a backup.");
  return text;
}
function connect(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const sqlite = new DatabaseSync(path.join(dir, "business.sqlite"));
  sqlite.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS secret(id INTEGER PRIMARY KEY, value BLOB);
 CREATE TABLE IF NOT EXISTS versions(id TEXT, rev INTEGER, at INTEGER, payload BLOB, PRIMARY KEY(id,rev));
 CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY, payload BLOB);`);
  return sqlite;
}
async function openVault(dir, storage) {
  ensure(
    await storage.isAsyncEncryptionAvailable(),
    process.platform === "linux"
      ? "Start and unlock a Secret Service keyring, then reopen BlizFlow."
      : "Operating system encryption unavailable",
  );
  if (
    process.platform === "linux" &&
    storage.getSelectedStorageBackend?.() === "basic_text"
  )
    throw Error("A secure Linux keyring is required. Start and unlock a Secret Service keyring, then reopen BlizFlow.");
  const sqlite = connect(dir);
  try {
    const secret = sqlite.prepare("SELECT value FROM secret WHERE id=1").get();
    const decoded = secret
      ? await storage.decryptStringAsync(Buffer.from(secret.value))
      : null;
    const key = decoded
      ? Buffer.from(decoded.result, "base64")
      : randomBytes(32);
    ensure(key.length === 32, "Invalid vault key");
    if (!secret || decoded.shouldReEncrypt) {
      const wrapped = await storage.encryptStringAsync(key.toString("base64"));
      sqlite
        .prepare(
          secret
            ? "UPDATE secret SET value=? WHERE id=1 AND value=?"
            : "INSERT INTO secret VALUES(1,?)",
        )
        .run(...(secret ? [wrapped, secret.value] : [wrapped]));
    }
    return attach(dir, sqlite, key, {
      encryptString: (text) => storage.encryptStringAsync(text),
      decryptString: async (buf) =>
        (await storage.decryptStringAsync(buf)).result,
    });
  } catch (error) {
    sqlite.close();
    throw error;
  }
}
function vault(dir, storage) {
  ensure(
    storage.isEncryptionAvailable(),
    "Operating system encryption unavailable",
  );
  const sqlite = connect(dir);
  const secret = sqlite.prepare("SELECT value FROM secret WHERE id=1").get();
  const key = secret
    ? Buffer.from(storage.decryptString(Buffer.from(secret.value)), "base64")
    : randomBytes(32);
  if (!secret)
    sqlite
      .prepare("INSERT INTO secret VALUES(1,?)")
      .run(storage.encryptString(key.toString("base64")));
  return attach(dir, sqlite, key, storage);
}
function attach(dir, sqlite, key, storage) {
  const latest = sqlite.prepare(
    "SELECT * FROM versions WHERE id=? ORDER BY rev DESC LIMIT 1",
  );
  const folder = path.join(dir, "Backups");
  fs.mkdirSync(folder, { recursive: true });
  function read(id, rev) {
    const row = rev
      ? sqlite
          .prepare("SELECT * FROM versions WHERE id=? AND rev=?")
          .get(id, rev)
      : latest.get(id);
    if (!row) throw Error("Unknown workspace revision");
    const data = JSON.parse(unseal(key, row.payload, id + ":" + row.rev));
    return { id, rev: row.rev, at: row.at, data };
  }
  function save(id, base, data) {
    const text = validate(data);
    const prev = latest.get(id);
    if ((prev?.rev ?? 0) !== base)
      throw Error("Conflict. A newer version exists. Reload before saving.");
    const rev = base + 1,
      at = Date.now();
    const payload = seal(key, text, id + ":" + rev);
    sqlite.exec("BEGIN IMMEDIATE");
    try {
      sqlite
        .prepare("INSERT INTO versions VALUES(?,?,?,?)")
        .run(id, rev, at, payload);
      sqlite
        .prepare("DELETE FROM versions WHERE id=? AND rev<=?")
        .run(id, rev - 20);
      sqlite.exec("COMMIT");
    } catch (err) {
      sqlite.exec("ROLLBACK");
      throw err;
    }
    return { rev, at };
  }
  function create(name) {
    if (typeof name !== "string" || name.length > 200)
      throw Error("Invalid business");
    const id = randomUUID();
    save(id, 0, { business: name.trim(), clients: [], invoices: [] });
    return read(id);
  }
  function list() {
    return sqlite
      .prepare(
        "SELECT id,MAX(at) AS at FROM versions GROUP BY id ORDER BY at DESC",
      )
      .all()
      .map(({ id }) => ({
        id,
        name: read(id).data.business || "Untitled business",
      }));
  }
  function draft(id, value) {
    if (!latest.get(id)) throw Error("Unknown business");
    if (value === null) sqlite.prepare("DELETE FROM drafts WHERE id=?").run(id);
    else if (value !== undefined) {
      const text = JSON.stringify(value);
      if (text.length > 100000) throw Error("Draft too large");
      sqlite
        .prepare("INSERT OR REPLACE INTO drafts VALUES(?,?)")
        .run(id, seal(key, text, "draft:" + id));
    }
    const row = sqlite.prepare("SELECT payload FROM drafts WHERE id=?").get(id);
    return row ? JSON.parse(unseal(key, row.payload, "draft:" + id)) : null;
  }
  function backup(id) {
    return storage.encryptString(validate(read(id).data));
  }
  function restoreCopy(data) {
    const id = randomUUID();
    save(id, 0, data);
    return read(id);
  }
  function restore(buf) {
    const text = storage.decryptString(buf);
    return typeof text === "string" ? parse(text) : text.then(parse);
  }
  function parse(text) {
    const data = JSON.parse(text);
    validate(data);
    return data;
  }
  async function rotate() {
    for (const { id } of list()) {
      const file = path.join(
        folder,
        id + "-" + new Date().getDay() + ".blizflow",
      );
      const tmp = file + "." + randomUUID() + ".tmp";
      await fs.promises.writeFile(tmp, await backup(id));
      await fs.promises.rename(tmp, file);
    }
  }
  return {
    read,
    save,
    create,
    list,
    draft,
    backup,
    restore,
    restoreCopy,
    rotate,
    folder,
    history: (id) =>
      sqlite
        .prepare("SELECT rev,at FROM versions WHERE id=? ORDER BY rev DESC")
        .all(id),
    close: () => {
      key.fill(0);
      sqlite.close();
    },
  };
}
module.exports = { vault, openVault, validate };
