<script setup lang="ts">
import { NuxtLink } from "#components";
import type { Row } from "~/utils/lessons";
import type { Item, Study } from "~~/shared/types/study";

definePageMeta({ layout: "app", middleware: "user-auth" });
const route = useRoute();
const { t } = useI18n();
const api = useApi();
const slug = String(route.params.slug);
const itemId = String(route.params.itemId);
const base = `/programs/${slug}/study`;
const { data: item, error, loading, refresh } = useLoad<Item>(`/programs/${slug}/items/${itemId}`);
const { data: study } = useLoad<Study>(`/programs/${slug}/study`);
useHead({ title: () => item.value?.title });

const { download, busy: downloading } = useDownload();
const { run, busy } = useAction();
const pages = ref<number | null>(null);
const color = computed(() => fieldColor(item.value?.field));
watch(item, (value) => (pages.value = value?.pagesRead ?? null), { immediate: true });

// The reading part of the same book, and the subject of this book.
const siblings = computed(
  () => termsOf(study.value?.nodes ?? []).find((node) => node.items.some((row) => row.id === itemId))?.items ?? [],
);
const reading = computed(() =>
  siblings.value.find((row) => row.type === "reading" && row.bookId && row.bookId === item.value?.bookId),
);
const subject = computed(() =>
  siblings.value.find((row) => row.type === "subject" && row.bookId && row.bookId === item.value?.bookId),
);
const current = computed(() => currentLesson(item.value));
const link = (row: Row) => rowLink(base, itemId, row);

// The section of the next lesson starts open.
const sections = computed(() => item.value?.sections ?? []);
const opened = ref<Record<string, boolean>>({});
const here = computed(
  () => sections.value.find((part) => part.rows.some((row) => row.id === current.value?.id)) ?? sections.value[0],
);

async function savePages() {
  const value = Math.round(Number(pages.value));
  if (Number.isNaN(value)) return;
  if (await run(() => api.put(`/programs/${slug}/items/${itemId}/pages`, { pagesRead: value }), t("common.saved")))
    await refresh();
}
const weekTotal = computed(() => item.value?.week?.reduce((sum, day) => sum + day.pages, 0) ?? 0);
const weekTop = computed(() => Math.max(1, ...(item.value?.week?.map((day) => day.pages) ?? [])));
</script>

<template>
  <div class="wrap flex flex-col">
    <UiBack :to="item?.type === 'reading' && subject ? `${base}/items/${subject.id}` : `${base}/plan`">
      {{ item?.type === "reading" && subject ? subject.title : (item?.node.name ?? $t("tabs.plan")) }}
    </UiBack>
    <UiLoadError v-if="error && !item" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !item" class="space-y-6">
      <UiSkeleton class="h-[232px] !rounded-[20px]" />
      <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-10">
        <UiSkeleton class="h-80 !rounded-[20px]" />
        <UiSkeleton class="h-80 !rounded-[20px]" />
      </div>
    </div>

    <template v-else-if="item.type === 'subject'">
      <StudySubjectHero :item="item" :lesson="current" :to="current && link(current)" />
      <div class="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
        <div class="min-w-0 space-y-5">
          <h2 class="text-h2 font-bold">{{ $t("study.path") }}</h2>
          <StudyUnit
            v-for="(part, i) in sections"
            :key="part.id"
            :section="part"
            :number="i + 1"
            :current="current?.id"
            :link="link"
            :open="opened[part.id] ?? part.id === here?.id"
            @update:open="opened[part.id] = !!$event"
          />
          <UiEmpty v-if="!sections.length" icon="book-open" :text="$t('study.no_lessons')" />
          <UiCard v-if="item.final" :tone="link(item.final) ? 'wash' : 'sand'" as="div">
            <component :is="link(item.final) ? NuxtLink : 'div'" :to="link(item.final)" class="flex items-center gap-4">
              <Icon
                name="lucide:award"
                class="shrink-0 text-[30px]"
                :class="link(item.final) ? 'text-acc' : 'text-mut'"
              />
              <span class="flex-1">
                <b class="block text-h4 font-bold leading-7">{{ item.final.title }}</b>
                <span class="text-[15px] text-mut">
                  {{
                    item.final.score !== null
                      ? $t("study.quiz_score", { count: num(item.final.questions), score: percent(item.final.score) })
                      : link(item.final)
                        ? $t("study.questions", { count: num(item.final.questions) })
                        : $t("study.final_later")
                  }}
                </span>
              </span>
              <Icon :name="link(item.final) ? 'lucide:chevron-left' : 'lucide:lock'" class="text-[22px] text-mut" />
            </component>
          </UiCard>
        </div>
        <aside class="space-y-5 xl:mt-[66px]">
          <StudyGoals :item="item" />
          <UiCard v-if="item.teacher" class="flex items-center gap-4">
            <img v-if="item.teacher.photo" :src="item.teacher.photo" alt="" class="size-14 rounded-full object-cover" />
            <UiAvatar v-else :name="item.teacher.name.replace(/^ناوی /, '')" :size="56" />
            <div class="min-w-0">
              <p class="text-[15px] leading-6 text-mut">{{ $t("study.teacher") }}</p>
              <p class="text-h4 font-semibold leading-8">{{ item.teacher.name }}</p>
            </div>
          </UiCard>
          <component
            :is="reading ? NuxtLink : 'div'"
            v-if="item.bookId && item.pageCount"
            :to="reading && `${base}/items/${reading.id}`"
            class="block rounded-2xl glass-card p-5 md:rounded-[20px] md:p-7"
          >
            <h2 class="text-h3 font-bold">{{ $t("study.reading") }}</h2>
            <div class="mt-2.5 flex items-start gap-4">
              <Icon name="lucide:book-open" class="mt-1 text-[24px] text-acc" />
              <div>
                <p class="text-body font-semibold leading-7">{{ item.book }}</p>
                <p class="text-[15px] text-mut">
                  {{ $t("study.pages", { read: num(item.pagesRead), total: num(item.pageCount) }) }}
                </p>
              </div>
            </div>
            <UiProgressBar
              :value="(item.pagesRead / item.pageCount) * 100"
              :color="color"
              class="mt-3"
              :label="item.book ?? ''"
            />
          </component>
          <StudyFiles v-if="item.files?.length" :files="item.files" />
        </aside>
      </div>
    </template>

    <div
      v-else
      class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-10"
    >
      <div class="space-y-6">
        <UiCard class="flex items-center gap-6 max-md:flex-col max-md:text-center md:!p-9">
          <UiArch :width="150" :height="200" :value="1" :color="color" class="w-[150px] md:self-start">
            <span class="mt-[30%] px-2 text-center text-[17px] font-semibold leading-7 text-white">
              {{ item.title }}
            </span>
          </UiArch>
          <div class="min-w-0 max-md:w-full md:flex-1">
            <h1 class="text-h2 font-bold md:text-h1">{{ item.title }}</h1>
            <p class="text-body text-mut">{{ $t("study.reading_of", { term: item.node.name }) }}</p>
            <p class="mt-3.5 text-[21px] font-semibold leading-8 text-acc">
              {{ $t("study.pages", { read: num(item.pagesRead), total: num(item.pageCount ?? 0) }) }}
            </p>
            <UiProgressBar
              :value="(item.pagesRead / (item.pageCount || 1)) * 100"
              :color="color"
              class="mt-2.5"
              :label="item.title"
            />
            <div v-if="item.hasFile" class="mt-3 flex flex-wrap gap-3">
              <UiButton icon="book-open" :href="`/api/v1/programs/${slug}/books/${item.bookId}/file`">
                {{ $t("study.read_book") }}
              </UiButton>
              <UiButton
                variant="plain"
                icon="download"
                :loading="downloading"
                @click="download(`/programs/${slug}/books/${item.bookId}/file`, item.title)"
              >
                {{ $t("common.download") }}
              </UiButton>
            </div>
          </div>
        </UiCard>
        <UiCard>
          <h2 class="text-h3 font-bold">{{ $t("study.read_today") }}</h2>
          <form class="mt-3 flex items-end gap-4 max-md:flex-col max-md:items-start" @submit.prevent="savePages">
            <UiInput
              v-model="pages"
              type="number"
              :max="item.pageCount ?? undefined"
              icon="book-open"
              :label="$t('study.page_number')"
              class="flex-1 max-md:w-full"
            />
            <UiButton type="submit" class="h-[54px]" :loading="busy">{{ $t("common.save") }}</UiButton>
          </form>
        </UiCard>
        <UiCard v-if="item.exam" tone="sand" as="div">
          <component :is="link(item.exam) ? NuxtLink : 'div'" :to="link(item.exam)" class="flex items-center gap-4">
            <Icon name="lucide:file-text" class="shrink-0 text-[28px] text-gold" />
            <span class="flex-1">
              <b class="block text-h4 font-bold leading-7">{{ $t("study.book_exam") }}</b>
              <span class="text-[15px]">
                {{
                  item.exam.score !== null
                    ? $t("study.quiz_score", { count: num(item.exam.questions), score: percent(item.exam.score) })
                    : link(item.exam)
                      ? $t("study.exam_open")
                      : $t(item.exam.unlockPages >= (item.pageCount ?? 0) ? "study.exam_last" : "study.exam_at", {
                          page: num(item.exam.unlockPages),
                        })
                }}
              </span>
            </span>
            <Icon :name="link(item.exam) ? 'lucide:chevron-left' : 'lucide:lock'" class="text-[22px] text-gold" />
          </component>
        </UiCard>
      </div>
      <UiCard>
        <h2 class="text-h3 font-bold">{{ $t("study.week") }}</h2>
        <div class="mt-4 flex h-[168px] items-end justify-between">
          <div v-for="day in item.week" :key="day.day" class="flex w-[30px] flex-col items-center">
            <b v-if="day.pages" class="text-[13px] font-semibold leading-5">{{ num(day.pages) }}</b>
            <span
              class="w-full"
              :class="day.pages ? 'rounded-md' : 'rounded-sm bg-line'"
              :style="{
                height: day.pages ? `${Math.max(8, (day.pages / weekTop) * 105)}px` : '4px',
                background: day.pages ? color : undefined,
              }"
            />
            <span class="mt-1.5 text-[15px] leading-6 text-mut">{{ weekdayShort(day.day) }}</span>
          </div>
        </div>
        <p class="mt-3 text-[15px] text-mut">{{ $t("study.week_total", { count: num(weekTotal) }) }}</p>
      </UiCard>
    </div>
  </div>
</template>
