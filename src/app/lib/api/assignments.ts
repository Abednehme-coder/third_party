import { apiRequest } from "./client";
import type { Assignment, CaseStatus, PaymentMode } from "@/app/types";

type Dto = Record<string, unknown>;

function mapAssignment(d: Dto): Assignment {
  return {
    id: String(d.id ?? ""),
    itemType: d.item_type as Assignment["itemType"],
    referenceNumber: String(d.reference_number ?? ""),
    employeeName: String(d.employee_name ?? ""),
    itemName: String(d.item_name ?? ""),
    dosageOrNotes: String(d.detail ?? ""),
    paymentMode: d.payment_mode ? (d.payment_mode as PaymentMode) : null,
    caseStatus: (d.case_status as Assignment["caseStatus"]) ?? "pending",
    receivedAt: d.received_at ? new Date(d.received_at as string) : null,
    paidAt: d.paid_at ? new Date(d.paid_at as string) : null,
    createdAt: new Date(d.created_at as string),
  };
}

type PaginatedResponse = { count: number; next: string | null; previous: string | null; results: Dto[] };

export async function listAssignments(search?: string): Promise<Assignment[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  params.set("page_size", "100");

  const all: Assignment[] = [];
  let path: string | null = `/api/health/third-party/assignments/?${params}`;

  while (path) {
    const data: PaginatedResponse = await apiRequest<PaginatedResponse>({ path, method: "GET", auth: true });
    all.push(...data.results.map(mapAssignment));
    path = data.next;
  }

  return all;
}

// The backend answers both actions below with the new case_status only.
type StatusResponse = { case_status: CaseStatus };

const DATE_LOOKUP_TIMEOUT_MS = 3000;

/** The dates the backend recorded; empty if they cannot be read in time, as the action itself succeeded. */
async function recordedDates(item: Assignment): Promise<Pick<Assignment, "receivedAt" | "paidAt">> {
  const listed = await Promise.race([
    listAssignments(item.referenceNumber).catch(() => []),
    new Promise<Assignment[]>((resolve) => setTimeout(() => resolve([]), DATE_LOOKUP_TIMEOUT_MS)),
  ]);
  const saved = listed.find((a) => a.id === item.id && a.itemType === item.itemType);
  return { receivedAt: saved?.receivedAt ?? item.receivedAt, paidAt: saved?.paidAt ?? item.paidAt };
}

export async function handoverItem(item: Assignment, paymentMode: PaymentMode): Promise<Assignment> {
  const d = await apiRequest<StatusResponse>({
    path: `/api/health/third-party/${item.itemType}/${item.id}/handover/`,
    method: "POST",
    auth: true,
    body: { payment_mode: paymentMode },
  });
  return { ...item, caseStatus: d.case_status, paymentMode, ...(await recordedDates(item)) };
}

export async function markPaid(item: Assignment): Promise<Assignment> {
  const d = await apiRequest<StatusResponse>({
    path: `/api/health/third-party/${item.itemType}/${item.id}/mark-paid/`,
    method: "POST",
    auth: true,
  });
  return { ...item, caseStatus: d.case_status, ...(await recordedDates(item)) };
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiRequest({
    path: "/api/health/third-party/auth/change-password/",
    method: "POST",
    auth: true,
    body: { current_password: currentPassword, new_password: newPassword },
  });
}

export async function thirdPartyLogin(
  username: string,
  password: string,
): Promise<{ access: string }> {
  return apiRequest<{ access: string }>({
    path: "/api/health/third-party/auth/login/",
    method: "POST",
    body: { username, password },
  });
}
