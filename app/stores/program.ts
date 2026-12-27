import { defineStore } from "pinia";
import { apiFetch } from "~/utils/api-fetch";

interface Enrollment {
  id: string;
  status: string;
  mode: string;
  slug: string;
  title: string;
  cohort: string | null;
}

let loading: Promise<void> | null = null;

// The program the learner studies, or the main one.
export const useProgramStore = defineStore("program", {
  state: () => ({ slug: "judi", enrolled: false, owner: null as string | null, ready: false }),
  getters: {
    base: (state) => `/programs/${state.slug}`,
    // Where a signed-in learner starts.
    home: (state) => `/programs/${state.slug}/${state.enrolled ? "study" : "join"}`,
  },
  actions: {
    // Load once per learner.
    load(force = false): Promise<void> {
      const user = useUserAuthStore().user?.id ?? null;
      if (this.ready && this.owner === user && !force) return Promise.resolve();
      loading ??= this.fetch(user).finally(() => (loading = null));
      return loading;
    },
    async fetch(user: string | null) {
      const rows = user ? (await apiFetch<Enrollment[]>("/me/enrollments")).data : [];
      const active = rows.find((row) => row.status === "active");
      if (active) this.slug = active.slug;
      else this.slug = (await apiFetch<{ slug: string }>("/programs/current")).data.slug;
      this.enrolled = !!active;
      this.owner = user;
      this.ready = true;
    },
  },
});
