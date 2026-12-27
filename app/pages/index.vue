<script setup lang="ts">
interface Field {
  id: string;
  name: string;
  sciences: string[];
}
interface Page {
  hero: { badge?: string; buttons?: [string, string]; title: string[]; text: string };
  story: { verse: string; source: string; text: string; facts: Array<[string, string]> };
  goal: { title: string; text: string; outcomes: string[] };
  stagesIntro: { title: string; text: string };
  stages: Array<{ duration: string; sciences: number; highlights: string[] }>;
  fields: Field[];
  day: {
    title: string;
    text: string;
    start: string;
    end: string;
    modes: Array<{ icon: string; title: string; who: string; text: string }>;
    rules: string[];
  };
  certificate: { title: string; text: string };
  join: { title: string; steps: Array<[string, string]> };
  faq: Array<[string, string]>;
  closing: { title: string; text: string };
  motivation?: { title: string; text: string };
  motto?: string;
  texts?: Record<string, string>;
  hidden?: string[];
  order?: string[];
}
interface Program {
  title: string;
  description: string;
  page: Page;
  nodes: Array<{
    id: string;
    name: string;
    depth: number;
    order: number;
    months: number | null;
    parentId: string | null;
    description: string;
  }>;
  items: Array<{ id: string; type: string; title: string; book: string | null; field: string | null; nodeId: string }>;
}

definePageMeta({ layout: false });
const { t } = useI18n();
const auth = useUserAuthStore();
const program = useProgramStore();
const { data, error, refresh } = await useLoad<Program>("/programs/current");
if (apiStatus(error.value) === 404) throw createError({ statusCode: 404, fatal: true });
// The page editor sends its draft here to show it.
const draft = ref<Page | null>(null);
const page = computed(() => draft.value ?? data.value?.page);
const preview = !!useRoute().query.preview;
const text = provideHomeText(() => page.value?.texts);
useSeoMeta({
  title: () => data.value?.title,
  titleTemplate: "%s",
  description: () => data.value?.description,
  ogTitle: () => data.value?.title,
  ogDescription: () => data.value?.description,
});

// The opening plays each time the site is opened or refreshed, not when moving between pages.
const play = useState("home-opening", () => !preview);
onMounted(() => {
  // Pictures do not know the visitor wants less motion, so the opening is skipped here.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) play.value = false;
  if (!preview || window.parent === window) return;
  window.addEventListener("message", receive);
  window.parent.postMessage("judi-ready", location.origin);
});
onBeforeUnmount(() => {
  play.value = false;
  window.removeEventListener("message", receive);
});

async function receive(event: MessageEvent) {
  if (event.origin !== location.origin || event.source !== window.parent || !event.data?.judiPage) return;
  draft.value = JSON.parse(event.data.judiPage);
  await nextTick();
  const part = document.querySelector(`[data-part="${event.data.part}"]`);
  if (part) window.scrollTo({ top: part.getBoundingClientRect().top + window.scrollY, behavior: "instant" });
}

if (!preview) useReveal("[data-part]:not([data-part=hero]) > :not(picture, .absolute)");

// A soft light follows the mouse over the cards.
function shine(event: PointerEvent) {
  const card = (event.target as Element).closest<HTMLElement>(".spot");
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--x", `${event.clientX - rect.left}px`);
  card.style.setProperty("--y", `${event.clientY - rect.top}px`);
}

const rise = (delay: string) =>
  play.value ? { animation: `rise .9s cubic-bezier(.2,.8,.2,1) ${delay} both` } : undefined;

const PARTS = ["story", "goal", "stages", "plan", "sciences", "study", "motivation", "certificate", "join", "faq"];
// Staff can change the order of the sections.
const parts = computed(() => [
  ...(page.value?.order ?? []),
  ...PARTS.filter((part) => !page.value?.order?.includes(part)),
]);
const place = (part: string) => ({ order: parts.value.indexOf(part) + 1 });
const shows = (part: string) => !page.value?.hidden?.includes(part);
const cta = computed(() =>
  auth.isLoggedIn
    ? { to: program.home, label: t("nav.my_study") }
    : { to: "/signup", label: page.value?.hero.buttons?.[0] || t("auth.signup") },
);

const STAGES = [
  { color: "var(--acc)", star: "var(--acc)", track: "var(--soft)", text: "text-acc" },
  { color: "var(--color-sunnah)", star: "var(--color-sunnah)", track: "var(--wash)", text: "text-acc" },
  { color: "var(--color-fiqh)", star: "var(--color-fiqh)", track: "var(--claybg)", text: "text-clay" },
];
// Heights of the first, middle and last arch: phone, tablet and desktop.
const HEIGHTS = { small: [150, 195, 250], medium: [400, 480, 590], large: [440, 560, 760] };

// The arches rise from the first to the last, however many there are.
function heightOf(sizes: number[], index: number, count: number) {
  const step = count > 3 ? (index * 2) / (count - 1) : index;
  const low = Math.min(Math.floor(step), 1);
  return Math.round(sizes[low]! + (sizes[low + 1]! - sizes[low]!) * (step - low));
}

// Subjects of a stage and of everything inside it.
function subjectsIn(nodeId: string): number {
  const own = data.value!.items.filter((item) => item.nodeId === nodeId && item.type === "subject").length;
  const inside = data.value!.nodes.filter((node) => node.parentId === nodeId);
  return own + inside.reduce((sum, node) => sum + subjectsIn(node.id), 0);
}

// What the page editor does not say about a stage comes from the plan.
const stages = computed(() => {
  const nodes = (data.value?.nodes ?? []).filter((node) => node.depth === 1);
  return nodes.map((node, i) => {
    const written = page.value!.stages[i];
    return {
      ...node,
      duration: written?.duration ?? "",
      sciences: written?.sciences || subjectsIn(node.id),
      highlights: written?.highlights ?? [],
      look: {
        ...STAGES[i % STAGES.length]!,
        small: heightOf(HEIGHTS.small, i, nodes.length),
        medium: heightOf(HEIGHTS.medium, i, nodes.length),
        height: heightOf(HEIGHTS.large, i, nodes.length),
      },
    };
  });
});

const terms = computed(() => (data.value?.nodes ?? []).filter((node) => node.parentId === stages.value[0]?.id));
const termId = ref("");
const term = computed(() => terms.value.find((row) => row.id === termId.value) ?? terms.value[0]);
const items = computed(() => (data.value?.items ?? []).filter((item) => item.nodeId === term.value?.id));
const subjects = computed(() => items.value.filter((item) => item.type === "subject"));
const books = computed(() => items.value.filter((item) => item.type === "reading" || item.book).length);
const allSubjects = ref(false);

const field = ref("");
const activeField = computed(() => field.value || page.value?.fields[0]?.id || "");
const scienceCount = computed(() => page.value?.fields.reduce((sum, row) => sum + row.sciences.length, 0) ?? 0);
const question = ref(0);
</script>

<template>
  <div class="relative isolate" @pointermove="shine">
    <UiPageLight />
    <AppPublicHeader over :play="play" />
    <UiLoadError v-if="!page" class="min-h-dvh pt-40" :error="error" @retry="refresh()" />
    <main v-else class="flex flex-col">
      <section data-part="hero" class="relative h-[846px] md:h-[1060px] xl:h-[900px]">
        <HomeScene :play="play" />
        <div class="flex flex-col items-center px-5 pt-[88px] text-center text-white md:pt-[118px] xl:pt-[108px]">
          <p
            class="flex h-9 items-center gap-2 rounded-full glass px-4 text-[15px] font-semibold"
            :class="!page.hero.badge && 'invisible'"
            :style="rise('.6s')"
          >
            <UiStar :size="13" halo />
            {{ page.hero.badge }}
          </p>
          <HomeLogo :play="play" :alt="data!.title" class="mt-3.5 w-[278px] md:mt-[18px] md:w-[490px] xl:w-[413px]" />
          <h1 class="text-hero font-bold md:-mt-[15px] xl:-mt-[30px]" :style="rise('5.3s')">
            {{ page.hero.title.join(" ") }}
          </h1>
          <p class="mt-1 text-lead text-[#e3edf7]" :style="rise('5.45s')">{{ page.hero.text }}</p>
          <div class="mt-5 flex w-full justify-center gap-3 md:mt-[31px] xl:mt-5 md:gap-4" :style="rise('5.6s')">
            <UiButton variant="light" :to="cta.to" class="max-md:!h-11 max-md:!w-auto max-md:!px-5 max-md:!text-[15px]">
              {{ cta.label }}
            </UiButton>
            <NuxtLink
              to="#stages"
              class="flex h-11 items-center justify-center rounded-xl glass-dark px-5 text-[15px] font-semibold md:h-[52px] md:px-6 md:text-[16px]"
            >
              {{ page.hero.buttons?.[1] || $t("home.see") }}
            </NuxtLink>
          </div>
        </div>
        <dl
          class="absolute inset-x-4 bottom-[22px] mx-auto flex max-w-[920px] rounded-3xl glass-card px-1 py-2.5 md:inset-x-[60px] md:bottom-12 md:px-5 md:py-3 xl:bottom-[38px]"
          :style="rise('5.8s')"
        >
          <div
            v-for="[value, label] in page.story.facts"
            :key="label"
            class="flex flex-1 flex-col-reverse text-center not-first:border-s not-first:border-line"
          >
            <dt class="text-[11px] leading-5 text-mut md:text-[15px] md:leading-7">{{ label }}</dt>
            <dd class="text-[25px] font-semibold leading-[1.15] text-acc md:text-[36px] md:leading-[1.3]">
              {{ value }}
            </dd>
          </div>
        </dl>
      </section>

      <section
        v-if="shows('story')"
        data-part="story"
        :style="place('story')"
        id="about"
        class="wrap scroll-mt-20 pb-[94px] pt-[37px] text-center md:pb-[110px] md:pt-[82px] xl:pb-[148px] xl:pt-24"
      >
        <p class="font-quran text-[31px] leading-[1.6] text-acc md:text-[58px]" lang="ar">{{ page.story.verse }}</p>
        <p class="mt-1.5 text-body text-mut max-md:text-[16px] md:mt-3.5">{{ page.story.source }}</p>
        <p class="mx-auto mt-3 max-w-[820px] text-lead md:mt-6">{{ page.story.text }}</p>
      </section>

      <section v-if="shows('goal')" data-part="goal" :style="place('goal')" class="wrap">
        <div
          class="grid gap-6 rounded-[22px] glass-card spot px-[22px] pb-[18px] pt-[15px] md:rounded-[28px] md:p-10 md:max-xl:gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(472px,1fr)] xl:gap-14 xl:rounded-[32px] xl:p-14"
        >
          <div>
            <h2 class="text-h2 font-bold">{{ page.goal.title }}</h2>
            <p class="mt-6 text-body text-mut max-md:text-[16px] md:mt-6 xl:mt-[25px] xl:text-lead">
              {{ page.goal.text }}
            </p>
          </div>
          <ul>
            <li
              v-for="row in page.goal.outcomes"
              :key="row"
              class="group flex items-start gap-3 py-[11px] text-[16px] font-semibold leading-[27px] md:py-[12px] md:text-[17px] md:leading-[29px] xl:gap-4 xl:border-b xl:border-line xl:py-4 xl:text-[21px] xl:leading-[35.700px] xl:first:pt-[18px] xl:last:border-0 xl:last:pb-0"
            >
              <UiStar
                :size="16"
                halo
                class="mt-[5px] transition-transform duration-500 group-hover:scale-125 group-hover:rotate-90 xl:mt-2 xl:!size-5"
              />
              {{ row }}
            </li>
          </ul>
        </div>
      </section>

      <section
        v-if="shows('stages')"
        data-part="stages"
        :style="place('stages')"
        id="stages"
        class="wrap scroll-mt-20 pt-[75px] md:pt-28 xl:pt-[158px]"
      >
        <h2 class="text-h2 font-bold">{{ page.stagesIntro.title }}</h2>
        <p class="mt-1.5 max-w-[600px] text-lead text-mut md:mt-2.5">{{ page.stagesIntro.text }}</p>
        <HomeStages :stages="stages" class="mt-6 xl:-mt-[100px]" />
        <ul class="mt-6 md:hidden">
          <li
            v-for="stage in stages"
            :key="stage.id"
            class="flex items-center justify-between border-b border-line py-[17px] last:border-0"
          >
            <div>
              <h3 class="text-[18px] font-bold leading-[27px]">{{ stage.name }}</h3>
              <p class="text-[15px] leading-[26px] text-mut">
                {{
                  [stage.description, text("sciences_count", { count: num(stage.sciences) })].filter(Boolean).join("، ")
                }}
              </p>
            </div>
            <b class="text-[15px] font-semibold">{{ stage.duration.split("،")[0] }}</b>
          </li>
        </ul>
      </section>

      <section
        v-if="shows('plan') && term"
        data-part="plan"
        :style="place('plan')"
        class="wrap pt-[60px] md:pt-28 xl:pt-36"
      >
        <div
          class="grid gap-6 rounded-[22px] glass-card spot px-[22px] py-6 md:rounded-[28px] md:p-10 xl:grid-cols-[minmax(0,430fr)_minmax(588px,588fr)] xl:gap-7 xl:rounded-[32px] xl:p-14"
        >
          <div>
            <h2 class="text-h2 font-bold xl:max-w-[430px]">{{ text("term_title", { term: term.name }) }}</h2>
            <p class="mt-2.5 text-lead text-mut xl:mt-4 xl:max-w-[415px]">
              {{
                text("term_text", {
                  subjects: num(subjects.length),
                  months: num(term.months ?? 6),
                  books: num(books),
                })
              }}
            </p>
            <div class="mt-4 flex gap-[9px]">
              <button
                v-for="row in terms"
                :key="row.id"
                type="button"
                class="h-8 rounded-lg px-[13px] text-[14px] font-semibold"
                :class="row.id === term.id ? 'bg-wash text-acc' : 'bg-sand text-mut hover:text-ink'"
                :aria-pressed="row.id === term.id"
                @click="termId = row.id"
              >
                {{ row.name }}
              </button>
            </div>
          </div>
          <div>
            <ul>
              <li
                v-for="(subject, i) in subjects"
                :key="subject.id"
                class="group flex gap-4 border-b border-line py-[17px] last:border-0 max-md:gap-3.5 md:items-center md:first:pt-3 xl:py-4"
                :class="!allSubjects && i > 5 && 'max-md:hidden'"
              >
                <UiStar
                  :size="20"
                  :color="fieldColor(subject.field)"
                  class="transition-transform duration-500 group-hover:scale-125 group-hover:rotate-90 max-md:mt-4 max-md:!size-[18px]"
                />
                <span class="flex-1 md:flex md:items-center">
                  <b
                    class="block text-[16px] font-semibold leading-[25px] md:w-[306px] md:text-[17px] md:leading-[29px] md:max-xl:w-[306px]"
                  >
                    {{ subject.title }}
                  </b>
                  <span class="block flex-1 text-[15px] leading-[25px] text-mut md:text-[17px] md:leading-[29px]">
                    {{ subject.book }}
                  </span>
                </span>
              </li>
            </ul>
            <UiButton
              v-if="subjects.length > 6 && !allSubjects"
              variant="plain"
              block
              class="mt-3 md:hidden"
              @click="allSubjects = true"
            >
              {{ text("all_subjects", { count: num(subjects.length) }) }}
            </UiButton>
          </div>
        </div>
      </section>

      <section
        v-if="shows('sciences')"
        data-part="sciences"
        :style="place('sciences')"
        id="sciences"
        class="relative mt-9 scroll-mt-10 text-white md:mt-14 xl:mt-[72px]"
      >
        <UiScene class="!rounded-none" />
        <div
          class="wrap relative grid items-start gap-x-[70px] pb-[46px] pt-9 md:py-14 xl:grid-cols-[minmax(0,470fr)_minmax(0,620fr)] xl:grid-rows-[auto_1fr] xl:py-[72px]"
        >
          <h2 class="text-h2 font-bold xl:mt-3.5">
            {{ text("sciences_title", { count: num(scienceCount), fields: num(page.fields.length) }) }}
          </h2>
          <HomeSciencesWheel
            :fields="page.fields"
            :active="activeField"
            class="mx-auto mt-3 max-w-[342px] md:mt-8 md:max-w-[560px] xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mt-0 xl:max-w-[760px]"
            @pick="field = $event"
          />
          <div class="mt-9 space-y-2 md:mt-12 xl:mt-[31px]">
            <div
              v-for="row in page.fields"
              :key="row.id"
              class="rounded-[14px]"
              :class="row.id === activeField ? 'glass-flat' : 'glass-dark'"
            >
              <button
                type="button"
                class="flex w-full items-center gap-3 px-[17px] py-[9px] text-start text-[16px] font-semibold leading-[27px] md:py-2.5 md:text-[17px] md:leading-[29px]"
                :aria-expanded="row.id === activeField"
                @click="field = row.id"
              >
                <UiStar
                  :size="18"
                  :color="row.id === activeField ? '#fff' : row.id === 'quran' ? '#8FB6E0' : fieldColor(row.id)"
                  :halo="row.id === 'arabic' && row.id !== activeField"
                />
                <span class="flex-1">{{ row.name }}</span>
                <span class="text-[#e6ecf2]">{{ num(row.sciences.length) }}</span>
              </button>
              <p
                v-if="row.id === activeField"
                class="px-[17px] pb-6 text-[15px] md:pb-3.5 leading-[25.500px] text-[#e6ecf2]"
              >
                {{ row.sciences.join("، ") }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="shows('study')"
        data-part="study"
        :style="place('study')"
        id="study"
        class="wrap scroll-mt-20 pt-9 md:pt-[56px] xl:pt-[76px]"
      >
        <h2 class="text-h2 font-bold">{{ page.day.title }}</h2>
        <p class="mt-1.5 text-lead text-mut md:mt-2">{{ page.day.text }}</p>
        <HomeLessons class="mt-9 md:mt-7" />
        <p class="mt-3 flex justify-between text-[15px] font-semibold text-mut">
          <span>{{ page.day.start }}</span>
          <span>{{ page.day.end }}</span>
        </p>
        <div class="mt-9 grid gap-[15px] md:grid-cols-2 md:gap-6 xl:mt-[42px]">
          <UiCard
            v-for="mode in page.day.modes"
            :key="mode.title"
            class="spot flex gap-4 !pb-[17px] !pt-[18px] md:!pb-6 md:!pt-6"
          >
            <Icon :name="`lucide:${mode.icon}`" class="mt-1 shrink-0 text-[30px] text-acc" />
            <div>
              <h3 class="text-h3 font-bold max-md:leading-8">{{ mode.title }}</h3>
              <p class="text-body font-semibold leading-7 text-acc max-md:text-[16px]">{{ mode.who }}</p>
              <p class="text-body leading-[29px] text-mut max-md:text-[16px]">{{ mode.text }}</p>
            </div>
          </UiCard>
        </div>
        <div class="mt-9 flex flex-col gap-x-8 gap-y-3 text-[16px] md:mt-8 md:text-[17px] xl:flex-row">
          <b class="font-semibold">{{ text("rules") }}</b>
          <p v-for="rule in page.day.rules" :key="rule" class="flex items-center gap-2">
            <Icon name="lucide:check" class="shrink-0 text-[18px] text-acc" />
            {{ rule }}
          </p>
        </div>
      </section>

      <section
        v-if="page.motivation && shows('motivation')"
        data-part="motivation"
        :style="place('motivation')"
        class="wrap pt-[72px] text-center md:pt-28 xl:pt-36"
      >
        <div class="rounded-[22px] glass-card spot px-6 py-10 md:rounded-[28px] md:py-16">
          <UiStar :size="26" halo class="mx-auto" />
          <h2 class="mt-4 text-h2 font-bold">{{ page.motivation.title }}</h2>
          <p class="mx-auto mt-3 max-w-[640px] text-lead text-mut">{{ page.motivation.text }}</p>
        </div>
      </section>

      <section
        v-if="shows('certificate')"
        data-part="certificate"
        :style="place('certificate')"
        class="wrap pt-[68px] md:pt-28 xl:pt-[134px]"
      >
        <div
          class="relative grid items-center gap-6 overflow-hidden rounded-[22px] p-5 text-white md:grid-cols-[minmax(0,1fr)_378px] md:rounded-[28px] md:p-9 xl:grid-cols-[minmax(0,1fr)_560px] xl:gap-12 xl:rounded-[32px] xl:p-14"
        >
          <UiScene />
          <div class="relative">
            <h2 class="text-h2 font-bold">{{ page.certificate.title }}</h2>
            <p class="mt-4 text-lead">{{ page.certificate.text }}</p>
            <UiButton variant="glass" to="/certificates/verify" class="mt-[18px] max-md:!hidden">
              {{ text("verify") }}
            </UiButton>
          </div>
          <HomeTilt class="relative">
            <CertificateCard
              class="max-xl:hidden"
              :name="text('learner')"
              :title="stages[0]?.name ?? ''"
              :description="stages[0]?.description"
              serial="JD-1-0042"
            />
            <CertificateCard
              small
              class="xl:hidden"
              :name="text('learner')"
              :title="stages[0]?.name ?? ''"
              serial="JD-1-0042"
            />
          </HomeTilt>
        </div>
      </section>

      <section v-if="shows('join')" data-part="join" :style="place('join')" class="wrap pt-20 md:pt-28 xl:pt-36">
        <h2 class="text-h2 font-bold">{{ page.join.title }}</h2>
        <ol class="mt-5 grid gap-[15px] md:mt-6 md:grid-cols-3 md:gap-6">
          <li
            v-for="([title, text], i) in page.join.steps"
            :key="title"
            class="flex gap-5 rounded-2xl glass-card spot px-5 py-[19px] md:block md:rounded-[20px] md:p-7"
          >
            <b
              class="w-[30px] shrink-0 text-[42px] font-semibold leading-[1.45] text-acc md:block md:text-[60px] md:leading-[1.4]"
            >
              {{ num(i + 1) }}
            </b>
            <div>
              <h3 class="text-h3 font-bold max-md:leading-8">{{ title }}</h3>
              <p class="text-body leading-[27px] text-mut max-md:text-[16px] md:leading-[29px]">{{ text }}</p>
            </div>
          </li>
        </ol>
      </section>

      <section
        v-if="shows('faq')"
        data-part="faq"
        :style="place('faq')"
        id="faq"
        class="wrap scroll-mt-20 pb-9 pt-[72px] md:pb-14 md:pt-28 xl:pb-[72px] xl:pt-36"
      >
        <div
          class="grid gap-6 rounded-[22px] glass-card spot px-[22px] pb-[21px] pt-[22px] md:grid-cols-[230px_minmax(0,1fr)] md:rounded-[28px] md:p-10 xl:grid-cols-[minmax(0,1fr)_minmax(648px,1.6fr)] xl:rounded-[32px] xl:p-14"
        >
          <h2 class="text-h2 font-bold">{{ text("faq") }}</h2>
          <div>
            <div
              v-for="([ask, answer], i) in page.faq"
              :key="ask"
              class="border-b border-line py-[18px] first:pt-2.5 last:border-0 xl:first:pt-[18px]"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 text-start text-[18px] font-bold leading-[34px] md:text-[19px]"
                :aria-expanded="question === i"
                @click="question = question === i ? -1 : i"
              >
                {{ ask }}
                <Icon
                  name="lucide:chevron-down"
                  class="shrink-0 text-[22px] text-acc transition-transform duration-300"
                  :class="question === i && 'rotate-180'"
                />
              </button>
              <div
                class="grid transition-[grid-template-rows] duration-300"
                :class="question === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
                :inert="question !== i"
              >
                <p class="overflow-hidden text-[16px] leading-[27px] text-mut md:text-[17px] md:leading-[29px]">
                  <span class="block pt-1">{{ answer }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="shows('closing')"
        data-part="closing"
        style="order: 99"
        class="relative h-[640px] overflow-hidden bg-deep px-5 pt-8 text-center text-white md:h-[860px] md:pt-14"
      >
        <picture>
          <source media="(width < 768px)" srcset="/art/night_m.svg" />
          <img src="/art/night.svg" alt="" class="absolute inset-0 size-full object-cover object-bottom" />
        </picture>
        <div class="relative mx-auto max-w-[680px] rounded-3xl glass px-5 py-6 md:px-11 md:pb-[35px] md:pt-10">
          <h2 class="text-h2 font-bold">{{ page.closing.title }}</h2>
          <p class="mt-4 text-lead text-[#e6ecf2]">{{ page.closing.text }}</p>
          <UiButton variant="light" :to="cta.to" class="mt-[18px]">{{ cta.label }}</UiButton>
        </div>
      </section>
    </main>
    <AppPublicFooter :motto="page?.motto" />
    <UiToasts />
  </div>
</template>
