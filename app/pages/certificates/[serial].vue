<script setup lang="ts">
interface Certificate {
  serial: string;
  name: string;
  title: string;
  program: string;
  issuedAt: string;
  valid: boolean;
}

const route = useRoute();
const { t } = useI18n();
useSeoMeta({ title: () => t("verify_certificate.title"), description: () => t("verify_certificate.text") });

const serial = computed(() => (route.params.serial === "verify" ? "" : String(route.params.serial).toUpperCase()));
const typed = ref(serial.value);
const { data, error, status, refresh } = await useLoad<Certificate>(() =>
  serial.value ? `/certificates/${encodeURIComponent(serial.value)}` : null,
);
const missing = computed(() => apiStatus(error.value) === 404);
watch(serial, (value) => (typed.value = value));

// Each certificate has its own address.
const search = () =>
  typed.value.trim() && navigateTo(`/certificates/${encodeURIComponent(typed.value.trim().toUpperCase())}`);
</script>

<template>
  <div class="flex flex-1 flex-col">
    <div class="wrap flex-1 pb-20 pt-2 md:pt-6">
      <UiPageTitle :title="$t('verify_certificate.title')" :text="$t('verify_certificate.text')" />
      <form class="flex max-w-[640px] flex-wrap items-end gap-4" @submit.prevent="search">
        <div class="min-w-[230px] flex-1" :class="missing && '[&_input]:border-2 [&_input]:border-clay'">
          <UiInput v-model="typed" icon="award" ltr :label="$t('certificates.serial')" placeholder="JD-1-0042" />
        </div>
        <UiButton type="submit" icon="search" class="h-[54px] max-md:w-full">
          {{ $t("verify_certificate.check") }}
        </UiButton>
      </form>
      <UiSkeleton v-if="status === 'pending'" class="mt-8 h-60 !rounded-[20px]" />
      <UiCard
        v-else-if="data && serial"
        class="mt-8 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between"
      >
        <div>
          <UiChip :tone="data.valid ? 'ok' : 'clay'">
            {{ $t(data.valid ? "verify_certificate.valid" : "verify_certificate.revoked") }}
          </UiChip>
          <h2 class="mt-4 text-h2 font-bold">{{ data.name }}</h2>
          <p class="mt-3 text-body text-mut">
            {{ $t("verify_certificate.certificate") }}
            <b class="font-semibold text-ink">{{ $t("verify_certificate.completed", { title: data.title }) }}</b>
          </p>
          <p class="mt-4 text-body text-mut">
            {{ $t("verify_certificate.issued") }}
            <b class="font-semibold text-ink">
              {{ monthDate(data.issuedAt) }}ی {{ num(localDay(data.issuedAt).slice(0, 4)) }}
            </b>
          </p>
        </div>
        <div v-if="data.valid" class="w-full xl:w-[480px]">
          <CertificateCard class="hidden md:block" :name="data.name" :title="data.title" :serial="data.serial" />
          <CertificateCard small class="md:hidden" :name="data.name" :title="data.title" :serial="data.serial" />
        </div>
      </UiCard>
      <UiCard v-else-if="missing" class="mt-8 flex flex-col items-center gap-6 max-md:text-center md:flex-row">
        <UiArchBadge icon="circle-alert" tone="clay" />
        <div>
          <h2 class="text-h2 font-bold">{{ $t("verify_certificate.missing") }}</h2>
          <p class="mt-1 text-lead text-mut">{{ $t("verify_certificate.missing_text") }}</p>
        </div>
      </UiCard>
      <UiLoadError v-else-if="error" :error="error" @retry="refresh()" />
    </div>
    <AppPublicFooter />
  </div>
</template>
