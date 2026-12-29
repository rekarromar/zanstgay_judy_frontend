import { defineStore } from "pinia";
import type { Me } from "~~/shared/types/api";
import { apiFetch, apiStatus } from "~/utils/api-fetch";
import { disconnectPush } from "~/utils/push";

let hydrating: Promise<void> | null = null;

// The signed-in learner. Tokens stay in HttpOnly cookies.
export const useUserAuthStore = defineStore("user-auth", {
  state: () => ({ user: null as Me | null, hydrated: false }),
  getters: { isLoggedIn: (state) => !!state.user },
  actions: {
    // Load the profile once per visit.
    hydrate(): Promise<void> {
      if (this.hydrated) return Promise.resolve();
      hydrating ??= this.load().finally(() => (hydrating = null));
      return hydrating;
    },
    // Load the profile now.
    async load() {
      try {
        this.user = (await apiFetch<Me>("/me")).data;
        this.hydrated = true;
      } catch (error) {
        if (apiStatus(error) !== 401) throw error;
        this.user = null;
        this.hydrated = true;
      }
    },
    async login(email: string, password: string) {
      await apiFetch("/auth/login", { method: "POST", body: { email, password } });
      await this.load();
    },
    async logout() {
      await disconnectPush();
      await apiFetch("/auth/logout", { method: "POST", body: {} }).catch(() => null);
      this.user = null;
    },
  },
});
