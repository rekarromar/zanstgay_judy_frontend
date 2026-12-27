import { defineStore } from "pinia";
import type { StaffMe } from "~~/shared/types/api";
import { apiFetch, apiStatus } from "~/utils/api-fetch";

export interface AdminCohort {
  id: string;
  name: string;
  programId: string;
  status: "planned" | "running" | "finished";
  requests: number;
  results: number;
  inviteOpen: boolean;
}
interface Context {
  programs: Array<{ id: string; slug: string; title: string; isPrimary: boolean }>;
  cohorts: AdminCohort[];
}

const RANK = { teacher: 0, manager: 1, owner: 2 };
let hydrating: Promise<void> | null = null;

// The signed-in staff member and the group chosen in the top bar.
export const useAdminAuthStore = defineStore("admin-auth", {
  state: () => ({
    staff: null as StaffMe | null,
    hydrated: false,
    context: { programs: [], cohorts: [] } as Context,
    cohortId: "",
    programId: "",
  }),
  getters: {
    cohort: (state) => state.context.cohorts.find((row) => row.id === state.cohortId) ?? null,
    // The chosen program, else the one of the chosen group.
    program: (state) => {
      const own = state.context.cohorts.find((row) => row.id === state.cohortId)?.programId;
      const find = (id?: string) => state.context.programs.find((row) => row.id === id);
      return find(state.programId) ?? find(own) ?? state.context.programs[0] ?? null;
    },
    requests: (state) => state.context.cohorts.reduce((sum, row) => sum + row.requests, 0),
  },
  actions: {
    // Is this role enough?
    can(role: keyof typeof RANK) {
      return !!this.staff && RANK[this.staff.role] >= RANK[role];
    },
    hydrate(): Promise<void> {
      if (this.hydrated) return Promise.resolve();
      hydrating ??= this.load().finally(() => (hydrating = null));
      return hydrating;
    },
    async load() {
      try {
        this.staff = (await apiFetch<StaffMe>("/admin/auth/me")).data;
        await this.refresh();
      } catch (error) {
        if (apiStatus(error) !== 401) throw error;
        this.staff = null;
      }
      this.hydrated = true;
    },
    // Groups and the numbers beside the menu.
    async refresh() {
      this.context = (await apiFetch<Context>("/admin/context")).data;
      const saved = this.cohortId || localStorage.getItem("judi-cohort") || "";
      this.cohortId = this.context.cohorts.some((row) => row.id === saved)
        ? saved
        : (this.context.cohorts[0]?.id ?? "");
      this.programId ||= localStorage.getItem("judi-program") ?? "";
    },
    choose(id: string) {
      this.cohortId = id;
      localStorage.setItem("judi-cohort", id);
      this.setProgram(this.cohort?.programId ?? "");
    },
    // Changing the program also moves to a group of it, when it has one.
    chooseProgram(id: string) {
      this.setProgram(id);
      const group = this.context.cohorts.find((row) => row.programId === id);
      if (group && this.cohort?.programId !== id) this.choose(group.id);
    },
    setProgram(id: string) {
      this.programId = id;
      localStorage.setItem("judi-program", id);
    },
    async login(username: string, password: string) {
      await apiFetch("/admin/auth/login", { method: "POST", body: { username, password } });
      await this.load();
    },
    async logout() {
      await apiFetch("/admin/auth/logout", { method: "POST", body: {} }).catch(() => null);
      this.staff = null;
    },
  },
});
