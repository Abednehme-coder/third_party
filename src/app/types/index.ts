export type CaseStatus = "pending" | "open" | "closed";
export type PaymentMode = "cooperative" | "insurance";
export type ItemType =
  | "prescription_medication"
  | "prescription_examination"
  | "direct_medication"
  | "direct_examination";

export interface Assignment {
  id: string;
  itemType: ItemType;
  referenceNumber: string;
  employeeName: string;
  itemName: string;
  dosageOrNotes: string;
  paymentMode: PaymentMode | null;
  caseStatus: CaseStatus;
  receivedAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
}

export interface ThirdPartyTokenPayload {
  third_party_id: string;
  third_party_name: string;
  token_type: "third_party";
}
