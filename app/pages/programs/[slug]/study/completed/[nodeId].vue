<script setup lang="ts">
definePageMeta({ layout: "app", middleware: "user-auth" });
interface Row {
  nodeId: string;
  title: string;
  description: string;
  serial: string | null;
  issued: boolean;
  name: string | null;
  design: { signature?: string } | null;
}

const nodeId = String(useRoute().params.nodeId);
const { t } = useI18n();
const { data: study, error, refresh, base } = useStudy();
const { data: certificates } = useLoad<Row[]>("/me/certificates");
const { download, busy } = useCertificateImage();
const card = ref<HTMLElement | null>(null);
const node = computed(() => study.value?.nodes.find((row) => row.id === nodeId));
const following = computed(
  () => study.value?.nodes[(study.value.nodes.findIndex((row) => row.id === nodeId) ?? -1) + 1],
);
const certificate = computed(() => certificates.value?.find((row) => row.nodeId === nodeId && row.issued));
useHead({ title: () => (node.value ? t("study.stage_completed", { name: node.value.name }) : "") });
// Only a passed stage has this page.
watch(node, (value) => value && !value.passed && navigateTo(`${base}/plan`, { replace: true }), { immediate: true });
</script>

<template>
  <div class="wrap">
    <UiLoadError v-if="error && !study" :error="error" @retry="refresh()" />
    <section
      v-else-if="node?.passed"
      class="relative flex flex-col items-center overflow-hidden rounded-[20px] px-5 py-12 text-center text-white md:py-16"
    >
      <UiScene />
      <div class="relative flex w-full flex-col items-center">
        <UiStar :size="40" halo />
        <h1 class="mt-6 text-h1 font-bold">{{ $t("study.stage_completed", { name: node.name }) }}</h1>
        <p class="mt-2 text-lead text-on-deep">
          {{ $t("study.stage_completed_text", { terms: num(node.children.length) }) }}
        </p>
        <template v-if="certificate">
          <div ref="card" class="mt-6 w-full max-w-[560px] md:mt-4">
            <CertificateCard
              class="hidden md:block"
              :name="certificate.name!"
              :title="certificate.title"
              :description="certificate.description"
              :serial="certificate.serial!"
              :signature="certificate.design?.signature"
            />
            <CertificateCard
              small
              class="mx-auto max-w-[302px] md:hidden"
              :name="certificate.name!"
              :title="certificate.title"
              :serial="certificate.serial!"
            />
          </div>
          <UiButton
            variant="light"
            icon="download"
            class="mt-6"
            :loading="busy"
            @click="download(card, certificate.serial!)"
          >
            {{ $t("study.download_certificate") }}
          </UiButton>
        </template>
        <p v-else class="mt-6 flex items-center gap-3 rounded-xl glass-flat px-5 py-4 text-body">
          <Icon name="lucide:award" class="text-[22px]" />
          {{ $t("study.certificate_wait") }}
        </p>
        <UiButton v-if="following" variant="glass" class="mt-6" :to="`${base}/plan`">
          {{ $t("study.start_stage", { name: following.name }) }}
        </UiButton>
      </div>
    </section>
    <UiSkeleton v-else class="h-[600px] !rounded-[20px]" />
  </div>
</template>
