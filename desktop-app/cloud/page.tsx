"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDocsFromServer,
  runTransaction,
} from "firebase/firestore";
import { db, auth } from "@/firebase";
import { needsTwoFactor } from "@/firebase/auth/two-factor";

type Kind = "clients" | "invoices";
type Values = Record<string, string | number | boolean>;
type Change = {
  kind: Kind;
  id: string;
  expected: Values | null;
  value: Values;
};

async function identity(expected?: string) {
  const user = auth.currentUser;
  if (
    !user ||
    !user.emailVerified ||
    (expected && user.uid !== expected) ||
    (await needsTwoFactor(user.uid)) ||
    auth.currentUser !== user
  )
    throw Error("Sign in and verify this account before synchronizing.");
  return { uid: user.uid, email: user.email };
}

function project(kind: Kind, d: Record<string, unknown>) {
  if (kind === "clients")
    return { name: d.name, email: d.email || "", phone: d.phone || "" };
  if (
    !["paid", "sent", "overdue"].includes(String(d.status)) ||
    !Array.isArray(d.lineItems) || d.lineItems.length!==1 ||
    d.lineItems[0]?.quantity !== 1 || Number(d.tax) > 0 || Number(d.discountAmount) > 0 ||
    d.enablePartialPayments ||
    d.enableRecurring
  )
    return null;
  return {
    number: d.invoiceNumber,
    client: d.clientName,
    business: d.companyName || "",
    issued: d.issueDate,
    due: d.dueDate,
    currency: d.currency,
    description: Array.isArray(d.lineItems)
      ? d.lineItems.map((item) => item.description).join("; ")
      : "",
    amount: d.total,
    paid: d.status === "paid",
  };
}

async function read(uid: string) {
  await identity(uid);
  async function get(kind: Kind) {
    const result = await getDocsFromServer(collection(db, "users", uid, kind));
    return result.docs.map((row) => {
      const d = row.data();
      return {
        id: row.id,
        key: kind === "clients" ? d.name : d.invoiceNumber,
        value: project(kind, d),
      };
    });
  }
  const [clients, invoices] = await Promise.all([
    get("clients"),
    get("invoices"),
  ]);
  await identity(uid);
  return { clients, invoices };
}

async function commit({ uid, changes }: { uid: string; changes: Change[] }) {
  await identity(uid);
  if (!uid || changes.length > 200) throw Error("Invalid sync batch");
  return runTransaction(db, async (tx) => {
    const refs = changes.map(({ kind, id }) => {
      if (!["clients", "invoices"].includes(kind) || !id || id.includes("/"))
        throw Error("Invalid record");
      return doc(db, "users", uid, kind, id);
    });
    const rows = await Promise.all(refs.map((ref) => tx.get(ref)));
    if (auth.currentUser?.uid !== uid) throw Error("Account changed");
    const now = new Date().toISOString();
    changes.forEach(({ kind, expected, value: v }, n) => {
      const row = rows[n];
      if (
        row.exists() !== !!expected ||
        (row.exists() &&
          JSON.stringify(project(kind, row.data())) !==
            JSON.stringify(expected))
      )
        throw Error("Cloud records changed. Refresh and retry.");
      const status = v.paid ? "paid" : "sent";
      const update =
        kind === "clients"
          ? { name: v.name, phone: v.phone, email: v.email }
          : { status };
      if (row.exists()) {
        tx.update(refs[n], { ...update, updatedAt: now });
      } else {
        const extra =
          kind === "clients"
            ? {}
            : {
                invoiceNumber: v.number,
                clientName: v.client,
                customerName: v.client,
                companyName: v.business,
                issueDate: v.issued,
                dueDate: v.due,
                currency: v.currency,
                total: v.amount,
                subtotal: v.amount,
                tax: 0,
                taxRate: 0,
                discountAmount: 0,
                subtotalAfterDiscount: v.amount,
                enablePaymentReminders: false,
                lineItems: [
                  {
                    description: v.description,
                    quantity: 1,
                    unitPrice: v.amount,
                    total: v.amount,
                  },
                ],
              };
        tx.set(refs[n], {
          ...update,
          ...extra,
          updatedAt: now,
          createdAt: now,
        });
      }
    });
    return true;
  });
}

export default function DesktopConnector() {
  const [message, setMessage] = useState("Verifying your account…");
  useEffect(() => {
    if (window.top !== window.self) return;
    let active = true;
    const target = window as Window & { blizFlowSync?: unknown };
    identity()
      .then(({ email }) => {
        if (!active) return;
        target.blizFlowSync = { identity: () => identity(), read, commit };
        setMessage(
          "Ready for " + email + ". Confirm the transfer in BlizFlow Desktop.",
        );
      })
      .catch(() => {
        if (active)
          setMessage(
            "Sign in with your verified email and complete two-factor verification.",
          );
      });
    return () => {
      active = false;
      delete target.blizFlowSync;
    };
  }, []);
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold">Desktop sync</h1>
      <p className="mt-3">{message}</p>
    </section>
  );
}
