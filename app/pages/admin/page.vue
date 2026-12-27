<script setup lang="ts">
import type { PageField } from "~~/shared/types/admin";

type Page = Record<string, any> & { hidden?: string[]; order?: string[] };

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.page") });
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const base = computed(
  () => `/admin/programs/${auth.context.programs.find((row) => row.isPrimary)?.id ?? auth.program?.id}`,
);
const { data, error, loading, refresh } = useLoad<{
  page: Page;
  pageDraft: Page | null;
  pageDraftAt: string | null;
  stages: number;
}>(() => `${base.value}/page`);

const line = (key: string): PageField => ({ key, kind: "line" });
const area = (key: string): PageField => ({ key, kind: "area" });

// What each section edits. `part` is its place in the page data; without it the page itself.
// The part "texts" holds the small texts of the page.
interface Group {
  part?: string;
  fields: PageField[];
}
const SECTIONS: Record<string, Group[]> = {
  hero: [{ part: "hero", fields: [area("text")] }],
  story: [
    {
      part: "story",
      fields: [{ key: "verse", kind: "quran" }, line("source"), area("text"), { key: "facts", kind: "pairs" }],
    },
  ],
  goal: [{ part: "goal", fields: [line("title"), area("text"), { key: "outcomes", kind: "list" }] }],
  stages: [
    { part: "stagesIntro", fields: [line("title"), area("text")] },
    {
      fields: [
        {
          key: "stages",
          kind: "cards",
          fields: [line("duration"), { key: "sciences", kind: "number" }, { key: "highlights", kind: "list" }],
        },
      ],
    },
    { part: "texts", fields: [line("sciences_count")] },
  ],
  plan: [{ part: "texts", fields: [line("term_title"), area("term_text"), line("all_subjects")] }],
  sciences: [
    { part: "texts", fields: [line("sciences_title"), line("science")] },
    { fields: [{ key: "fields", kind: "cards", fields: [line("name"), { key: "sciences", kind: "list" }] }] },
  ],
  study: [
    { part: "day", fields: [line("title"), area("text"), line("start"), line("end")] },
    { part: "texts", fields: [line("lesson"), line("hour")] },
    {
      part: "day",
      fields: [{ key: "modes", kind: "cards", fields: [line("title"), line("who"), area("text")] }],
    },
    { part: "texts", fields: [{ ...line("rules"), label: "rules_title" }] },
    { part: "day", fields: [{ key: "rules", kind: "list" }] },
  ],
  motivation: [{ part: "motivation", fields: [line("title"), area("text")] }],
  certificate: [
    { part: "certificate", fields: [line("title"), area("text")] },
    { part: "texts", fields: [line("verify"), line("learner")] },
  ],
  join: [{ part: "join", fields: [line("title"), { key: "steps", kind: "pairs" }] }],
  faq: [
    { part: "texts", fields: [{ ...line("faq"), label: "faq_title" }] },
    { fields: [{ key: "faq", kind: "pairs" }] },
  ],
  closing: [{ part: "closing", fields: [line("title"), area("text")] }, { fields: [line("motto")] }],
};
// Sections whose names come from the study plan.
const FROM_PLAN = ["stages", "plan"];

// The usual small texts, with places like {count} left open.
const PLACES = ["term", "subjects", "months", "books", "count", "fields"];
const open = Object.fromEntries(PLACES.map((name) => [name, `{${name}}`]));
const TEXTS = Object.fromEntries(
  Object.values(SECTIONS)
    .flat()
    .filter((group) => group.part === "texts")
    .flatMap((group) => group.fields.map(({ key }) => [key, t(`home.${key}`, open)])),
);
const FIXED = ["hero", "closing"];
const page = ref<Page | null>(null);
const saved = ref("");
const chosen = ref("hero");
const view = ref<"desktop" | "mobile">("desktop");
const section = computed(() => SECTIONS[chosen.value]!);
const hasPlaces = computed(() =>
  section.value.some(({ part, fields }) => part === "texts" && fields.some(({ key }) => TEXTS[key]!.includes("{"))),
);
const order = computed(() => ["hero", ...sortParts(page.value?.order), "closing"]);
const changed = computed(() => !!page.value && JSON.stringify(page.value) !== saved.value);

// Sections the saved order does not know keep their usual place at the end.
function sortParts(list: string[] = []) {
  const all = Object.keys(SECTIONS).filter((key) => !FIXED.includes(key));
  return [...list.filter((key) => all.includes(key)), ...all.filter((key) => !list.includes(key))];
}

watch(
  data,
  (value) => {
    if (!value) return;
    const next: Page = structuredClone(toRaw(value.pageDraft ?? value.page));
    // This section starts hidden until somebody turns it on.
    if (!next.motivation)
      Object.assign(next, {
        motivation: { title: t("admin.page.motivation_title"), text: t("admin.page.motivation_text") },
        hidden: [...(next.hidden ?? []), "motivation"],
      });
    next.texts = { ...TEXTS, ...next.texts };
    next.motto ??= t("footer.motto");
    // A stage added to the plan gets its own card.
    while (next.stages.length < value.stages) next.stages.push({ duration: "", sciences: 0, highlights: [] });
    page.value = next;
    saved.value = JSON.stringify(next);
  },
  { immediate: true },
);

const hidden = (key: string) => !!page.value?.hidden?.includes(key);
function toggle(key: string) {
  const list = page.value!.hidden ?? [];
  page.value!.hidden = hidden(key) ? list.filter((row) => row !== key) : [...list, key];
}
function move(from: number, to: number) {
  if (to < 1 || to > order.value.length - 2) return;
  page.value!.order = moved(order.value, from, to).slice(1, -1);
}

const title = computed({
  get: () => page.value!.hero.title.join(" "),
  set: (value: string) => (page.value!.hero.title = [value]),
});
const button = (index: 0 | 1, text: string) =>
  computed({
    get: () => page.value!.hero.buttons?.[index] ?? t(text),
    set: (value: string) => (page.value!.hero.buttons = [index ? first.value : value, index ? value : second.value]),
  });
const first: Ref<string> = button(0, "auth.signup");
const second: Ref<string> = button(1, "home.see");
const badge = computed({
  get: () => !!page.value!.hero.badge,
  set: (on: boolean) => (page.value!.hero.badge = on ? t("admin.page.badge") : ""),
});

// Empty rows are left out when the page is saved.
function tidy(part: Record<string, any>, fields: PageField[]) {
  for (const { key, kind, fields: inner } of fields) {
    if (!Array.isArray(part[key])) continue;
    if (kind === "list") part[key] = part[key].filter((row: string) => row.trim());
    if (kind === "pairs") part[key] = part[key].filter((row: string[]) => row.some((text) => text.trim()));
    if (kind === "cards") part[key].forEach((row: Record<string, any>) => tidy(row, inner ?? []));
  }
}

async function save(publish = false) {
  for (const { part, fields } of Object.values(SECTIONS).flat()) {
    const target = part ? page.value![part] : page.value!;
    if (target) tidy(target, fields);
  }
  const done = await run(
    async () => {
      await api.put(`${base.value}/page-draft`, { page: page.value });
      if (publish) await api.post(`${base.value}/page-publish`);
    },
    t(publish ? "admin.page.published" : "common.saved"),
  );
  if (done) await refresh();
}

// The real page is shown small and gets every change at once.
const frame = ref<HTMLIFrameElement | null>(null);
const box = ref<HTMLElement | null>(null);
const { width } = useElementSize(box);
const size = computed(() => (view.value === "desktop" ? { w: 1440, h: 930 } : { w: 390, h: 844 }));
const scale = computed(
  () => (view.value === "desktop" ? width.value : Math.min(width.value, 260)) / size.value.w || 0.2,
);
const show = () =>
  frame.value?.contentWindow?.postMessage(
    { judiPage: JSON.stringify(page.value), part: chosen.value },
    location.origin,
  );
watch([page, chosen], show, { deep: true });
useEventListener(
  "message",
  (event: MessageEvent) => event.origin === location.origin && event.data === "judi-ready" && show(),
);
useEventListener("beforeunload", (event: BeforeUnloadEvent) => changed.value && event.preventDefault());
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.page')" :text="$t('admin.page.text')">
      <UiButton size="md" variant="plain" :disabled="!changed" :loading="busy" @click="save()">
        {{ $t("admin.page.save_draft") }}
      </UiButton>
      <UiButton size="md" icon="globe" :disabled="busy || (!changed && !data?.pageDraft)" @click="save(true)">
        {{ $t("admin.publish") }}
      </UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !page" class="h-[560px] rounded-2xl" />
    <template v-else>
      <p
        v-if="data?.pageDraftAt"
        class="mb-4 flex items-center gap-3 rounded-[10px] bg-goldbg px-3.5 py-3 text-[14px] leading-6 md:mb-6"
      >
        <Icon name="lucide:circle-alert" class="shrink-0 text-[19px] text-gold" />
        {{ $t("admin.page.draft_note", { day: dayName(data.pageDraftAt), time: clock(data.pageDraftAt) }) }}
      </p>
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[290px_342px_minmax(0,1fr)]">
        <AdminCard :title="$t('admin.page.sections')" class="max-xl:order-2">
          <ul class="mt-2">
            <li
              v-for="(key, i) in order"
              :key="key"
              :data-sort="i"
              class="flex h-[41px] items-center gap-2.5 rounded-[10px] px-2.5"
              :class="chosen === key ? 'bg-wash' : 'hover:bg-wash/60'"
            >
              <AdminGrip v-if="!FIXED.includes(key)" :index="i" :label="$t(`admin.page.part.${key}`)" @move="move" />
              <span v-else class="w-[17px]" />
              <button
                type="button"
                class="flex-1 text-start text-[14px] font-semibold leading-[41px]"
                @click="chosen = key"
              >
                {{ $t(`admin.page.part.${key}`) }}
              </button>
              <button
                v-if="key !== 'hero'"
                type="button"
                class="grid size-8 place-items-center"
                :class="hidden(key) ? 'text-mut' : 'text-acc'"
                :aria-label="
                  $t(hidden(key) ? 'admin.page.show' : 'admin.page.hide', { name: $t(`admin.page.part.${key}`) })
                "
                @click="toggle(key)"
              >
                <Icon :name="hidden(key) ? 'lucide:eye-off' : 'lucide:eye'" class="text-[18px]" />
              </button>
              <Icon v-else name="lucide:eye" class="m-[7px] text-[18px] text-acc" />
            </li>
          </ul>
        </AdminCard>
        <AdminCard :title="$t(`admin.page.part.${chosen}`)" class="max-xl:order-3">
          <div class="mt-2">
            <UiInput
              v-if="chosen === 'hero'"
              v-model="title"
              small
              icon="pencil"
              class="mb-4"
              :label="$t('admin.page.field.heading')"
            />
            <div :key="chosen" class="space-y-4">
              <template v-for="(group, i) in section" :key="i">
                <AdminPageFields v-if="group.part" v-model="page[group.part]" :fields="group.fields" />
                <AdminPageFields v-else v-model="page" :fields="group.fields" />
              </template>
            </div>
            <p v-if="hasPlaces" class="mt-4 rounded-[10px] bg-wash px-3 py-2.5 text-[13px] leading-6 text-mut">
              {{ $t("admin.page.places") }}
            </p>
            <p v-if="FROM_PLAN.includes(chosen)" class="mt-4 text-[14px] leading-7 text-mut">
              {{ $t(`admin.page.from_plan_${chosen}`) }}
              <NuxtLink to="/admin/plan" class="font-semibold text-acc hover:underline">
                {{ $t("admin.menu.plan") }}
              </NuxtLink>
            </p>
            <template v-if="chosen === 'hero'">
              <div class="mt-4 grid grid-cols-2 gap-3">
                <UiInput v-model="first" small icon="link" :label="$t('admin.page.first')" />
                <UiInput v-model="second" small icon="link" :label="$t('admin.page.second')" />
              </div>
              <p class="mt-5 flex items-center gap-3 text-[14px] font-semibold leading-6">
                <UiSwitch v-model="badge" small :label="$t('admin.page.show_badge')" />
                {{ $t("admin.page.show_badge") }}
              </p>
              <UiInput
                v-if="badge"
                v-model.lazy="page.hero.badge"
                small
                icon="pencil"
                class="mt-3"
                :label="$t('admin.page.badge_text')"
              />
            </template>
          </div>
        </AdminCard>
        <AdminCard :title="$t('admin.certificates.preview')" class="max-xl:order-1">
          <template #side>
            <AdminSegment
              v-model="view"
              :options="[
                { value: 'desktop', label: $t('admin.page.desktop') },
                { value: 'mobile', label: $t('admin.page.mobile') },
              ]"
            />
          </template>
          <div ref="box" class="mt-3">
            <div
              dir="ltr"
              class="mx-auto overflow-hidden rounded-lg border border-line"
              :style="{ width: `${size.w * scale}px`, height: `${size.h * scale}px` }"
            >
              <iframe
                ref="frame"
                src="/?preview=1"
                :title="$t('admin.certificates.preview')"
                class="origin-top-left"
                :style="{ width: `${size.w}px`, height: `${size.h}px`, transform: `scale(${scale})` }"
              />
            </div>
          </div>
        </AdminCard>
      </div>
    </template>
  </div>
</template>
