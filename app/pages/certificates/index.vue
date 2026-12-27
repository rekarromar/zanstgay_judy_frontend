<script setup lang="ts">
definePageMeta({ layout: "app", middleware: "user-auth" });
interface Row {
  id: string | null;
  slug: string;
  title: string;
  description: string;
  nodeId: string;
  serial: string | null;
  issued: boolean;
  name: string | null;
  design: { signature?: string } | null;
}

const { t } = useI18n();
useHead({ title: () => t("tabs.certificates") });
const program = useProgramStore();
const { data, error, loading, refresh } = useLoad<Row[]>("/me/certificates");
const { data: study } = useLoad<{ nodes: Array<{ id: string; name: string; progress: number }> }>(
  program.enrolled ? `${program.base}/study` : null,
);
const { download, send, busy } = useCertificateImage();
const own = computed(() => data.value?.filter((row) => row.issued) ?? []);
const rest = computed(() => data.value?.filter((row) => !row.issued) ?? []);
const first = computed(() => study.value?.nodes.find((node) => node.id === rest.value[0]?.nodeId));
const cards = ref<HTMLElement[]>([]);
</script>

<template>
  <div class="wrap flex flex-1 flex-col">
    <UiPageTitle :title="$t('tabs.certificates')" :text="own.length ? $t('certificates.text') : undefined" />
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[440px] !rounded-[20px]" />
    <template v-else-if="own.length">
      <UiCard
        v-for="(row, i) in own"
        :key="row.nodeId"
        class="mb-6 flex flex-col gap-6 md:mb-8 xl:flex-row xl:items-center xl:gap-[124px]"
      >
        <div ref="cards" class="w-full xl:w-[520px]">
          <CertificateCard
            class="hidden md:block"
            :name="row.name!"
            :title="row.title"
            :description="row.description"
            :serial="row.serial!"
            :signature="row.design?.signature"
          />
          <CertificateCard
            small
            class="mx-auto max-w-[302px] md:hidden"
            :name="row.name!"
            :title="row.title"
            :serial="row.serial!"
          />
        </div>
        <div>
          <UiChip tone="ok">{{ $t("certificates.passed") }}</UiChip>
          <h2 class="mt-3 text-h2 font-bold">{{ row.title }}</h2>
          <p class="mt-3 text-body text-mut">
            {{ $t("certificates.serial") }}
            <NuxtLink :to="`/certificates/${row.serial}`" class="ms-1 hover:underline" dir="ltr">
              {{ row.serial }}
            </NuxtLink>
          </p>
          <div class="mt-3.5 flex gap-3">
            <UiButton icon="download" :loading="busy" @click="download(cards[i]!, row.serial!)">
              {{ $t("common.download") }}
            </UiButton>
            <UiButton variant="plain" icon="share-2" @click="send(row.title, row.serial!)">
              {{ $t("common.share") }}
            </UiButton>
          </div>
        </div>
      </UiCard>
      <div class="grid gap-4 md:grid-cols-2">
        <UiCard
          v-for="row in rest"
          :key="row.nodeId"
          tone="sand"
          class="flex items-center gap-4 !py-[26px] text-mut md:!px-7"
        >
          <Icon name="lucide:lock" class="text-[26px]" />
          <div>
            <h2 class="text-h3 font-bold leading-9">{{ row.title }}</h2>
            <p class="text-[15px] leading-6">{{ $t("certificates.not_yet") }}</p>
          </div>
        </UiCard>
      </div>
    </template>
    <div v-else class="flex flex-col items-center py-12 text-center md:pt-[55px]">
      <UiArchBadge icon="award" />
      <h2 class="mt-3 text-h2 font-bold">{{ $t("certificates.first") }}</h2>
      <p class="mt-1.5 text-lead text-mut">{{ $t("certificates.first_text", { name: rest[0]?.title }) }}</p>
      <template v-if="first">
        <UiProgressBar :value="first.progress * 100" class="mt-4 w-full max-w-[420px]" :label="first.name" />
        <p class="mt-4 text-body font-semibold text-acc">
          {{ $t("certificates.progress", { percent: percent(first.progress * 100), name: first.name }) }}
        </p>
      </template>
    </div>
  </div>
</template>
