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

const HANDED_OVER = "2026-03-04T09:00:00.000Z";
const PAID = "2026-03-05T10:00:00.000Z";

// The backend answers handover and mark-paid with the new status only; the
// dates it recorded come with the list.
function answerWith(caseStatus, recorded) {
  globalThis.fetch = async (url, { method }) => {
    if (method === "POST") return new Response(JSON.stringify({ case_status: caseStatus }));
    if (!recorded) return new Response("{}", { status: 500 });
    assert.match(String(url), /search=RX-TEST/);
    const others = { id: "other", item_type: "prescription_medication", created_at: PAID };
    const row = { id: "a1", item_type: "prescription_medication", ...recorded };
    return new Response(JSON.stringify({ count: 2, next: null, previous: null, results: [others, row] }));
  };
}

test("handover shows the date the backend recorded, not the computer's", async () => {
  answerWith("open", { received_at: HANDED_OVER });
  assert.deepEqual(await assignments.handoverItem(item, "cooperative"), {
    ...item,
    caseStatus: "open",
    paymentMode: "cooperative",
    receivedAt: new Date(HANDED_OVER),
  });
});

test("mark paid shows the date the backend recorded, not the computer's", async () => {
  answerWith("closed", { received_at: HANDED_OVER, paid_at: PAID });
  const open = { ...item, caseStatus: "open", paymentMode: "cooperative", receivedAt: new Date(HANDED_OVER) };
  assert.deepEqual(await assignments.markPaid(open), {
    ...open,
    caseStatus: "closed",
    paidAt: new Date(PAID),
  });
});

test("a recorded handover still succeeds when its date cannot be read back", async () => {
  answerWith("open", null);
  const updated = await assignments.handoverItem(item, "cooperative");
  assert.equal(updated.caseStatus, "open");
  assert.equal(updated.receivedAt, null);
});

test("a recorded handover does not wait for a date lookup that stalls", { timeout: 6000 }, async () => {
  globalThis.fetch = async (_url, { method }) =>
    method === "POST" ? new Response(JSON.stringify({ case_status: "open" })) : new Promise(() => {});
  const updated = await assignments.handoverItem(item, "cooperative");
  assert.equal(updated.caseStatus, "open");
  assert.equal(updated.receivedAt, null);
});

test("a direct examination offers payment and handover like any other item", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { AssignmentCard } = await vite.ssrLoadModule("/src/app/pages/DashboardPage.tsx");
  const { LanguageProvider } = await vite.ssrLoadModule("/src/app/contexts/LanguageContext.tsx");
  globalThis.localStorage.getItem = () => "en";
  const render = (itemType) => {
    const card = createElement(AssignmentCard, { item: { ...item, itemType }, onUpdate() {} });
    return renderToStaticMarkup(createElement(LanguageProvider, null, card));
  };
  assert.match(render("direct_examination"), /Handover/);
  assert.equal(render("direct_examination"), render("direct_medication"));
});

test("local development talks to a local backend", () => {
  const { target } = vite.config.server.proxy["/api"];
  assert.equal(new URL(target).hostname, "127.0.0.1");
});
