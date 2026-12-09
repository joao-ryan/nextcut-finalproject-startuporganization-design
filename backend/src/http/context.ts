export type Role = "superadmin" | "owner" | "admin" | "barber" | "client";

export interface RequestContext {
  userId: string;
  email?: string;
  shopId: string;
  role: Role;
}
