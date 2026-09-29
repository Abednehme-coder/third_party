import { apiRequest } from "./client";
import type { Assignment, ItemType, PaymentMode } from "@/app/types";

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

export async function handoverItem(
  type: ItemType,
  id: string,
  paymentMode: PaymentMode,
): Promise<Assignment> {
  const d = await apiRequest<Dto>({
    path: `/api/health/third-party/${type}/${id}/handover/`,
    method: "POST",
    auth: true,
    body: { payment_mode: paymentMode },
  });
  return mapAssignment(d);
}

export async function markPaid(type: ItemType, id: string): Promise<Assignment> {
  const d = await apiRequest<Dto>({
    path: `/api/health/third-party/${type}/${id}/mark-paid/`,
    method: "POST",
    auth: true,
  });
  return mapAssignment(d);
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
