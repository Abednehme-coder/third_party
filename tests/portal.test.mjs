import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let vite;
let assignments;

before(async () => {
  globalThis.localStorage = { getItem: () => "test-token", setItem() {}, removeItem() {} };
  vite = await createServer({
    cacheDir: path.join(os.tmpdir(), "provider-portal-test-vite"),
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  assignments = await vite.ssrLoadModule("/src/app/lib/api/assignments.ts");
});

after(() => vite.close());

const item = {
  id: "a1",
  itemType: "prescription_medication",
  referenceNumber: "RX-TEST",
  employeeName: "Test Person",
  itemName: "Test Medicine",
  dosageOrNotes: "1 a day",
  paymentMode: null,
  caseStatus: "pending",
  receivedAt: null,
  paidAt: null,
  createdAt: new Date("2026-01-01"),
};

// The backend answers handover and mark-paid with the new status only.
function answerWith(caseStatus) {
  globalThis.fetch = async () => new Response(JSON.stringify({ case_status: caseStatus }));
}

test("handover returns the same item with its new status", async () => {
  answerWith("open");
  const updated = await assignments.handoverItem(item, "cooperative");
  assert.ok(updated.receivedAt instanceof Date);
  assert.deepEqual(
    { ...updated, receivedAt: null },
    { ...item, caseStatus: "open", paymentMode: "cooperative" },
  );
});

test("mark paid returns the same item with its new status", async () => {
  answerWith("closed");
  const open = { ...item, caseStatus: "open", paymentMode: "cooperative", receivedAt: new Date() };
  const updated = await assignments.markPaid(open);
  assert.ok(updated.paidAt instanceof Date);
  assert.deepEqual({ ...updated, paidAt: null }, { ...open, caseStatus: "closed" });
});

test("local development talks to a local backend", () => {
  const { target } = vite.config.server.proxy["/api"];
  assert.equal(new URL(target).hostname, "127.0.0.1");
});
