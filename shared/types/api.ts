export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages?: number;
}
export interface ApiResponse<T> {
  success: boolean;
  status: number;
  message: string;
  code?: string;
  data: T;
  pagination?: Pagination;
  errors: Array<{ code: string; message: string; field?: string }> | null;
}

// Notifications of the browser on this device.
export type PushState = "loading" | "unsupported" | "blocked" | "off" | "on";

export interface Me {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gender: "male" | "female" | null;
  birthDate: string | null;
  country: string | null;
  city: string | null;
  locale: string;
  unread: number;
  hasPassword: boolean;
  emailVerified: boolean;
}

export interface StaffMe {
  id: string;
  name: string;
  role: "owner" | "manager" | "teacher";
  programs: Array<{ programId: string; role: "manager" | "teacher" }>;
}
