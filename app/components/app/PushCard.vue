<!-- <AppPushCard /> → asks a learner once to turn on notifications of this device; also keeps the bell fresh -->
<script setup lang="ts">
const { t } = useI18n();
const auth = useUserAuthStore();
const api = useApi();
const { state, later, check, enable, hide } = usePush();
const { run, busy } = useAction();
const toast = useToast();

const turnOn = () => run(async () => (await enable()) && toast.ok(t("push.done")));

// A notification came while the site is open.
async function onMessage(event: MessageEvent) {
  if (event.data !== "notification" || !auth.user) return;
  const me = await api.get<{ unread: number }>("/me").catch(() => null);
  if (me && auth.user) auth.user.unread = me.unread;
  await refreshNuxtData("load:/me/notifications");
}

onMounted(() => {
  check();
  if ("serviceWorker" in navigator) useEventListener(navigator.serviceWorker, "message", onMessage);
});
</script>

<template>
  <div v-if="auth.user?.emailVerified && state === 'off' && !later && !$route.meta.overArt" class="wrap mt-4">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-wash px-4 py-3.5 md:px-5" role="status">
      <Icon name="lucide:bell-ring" class="shrink-0 text-[22px] text-acc" />
      <p class="min-w-0 flex-1 text-[15px] leading-7">
        <b class="block font-semibold">{{ $t("push.title") }}</b>
        {{ $t("push.text") }}
      </p>
      <div class="flex gap-2.5 max-md:w-full">
        <UiButton size="md" icon="bell" class="max-md:flex-1" :loading="busy" @click="turnOn">
          {{ $t("push.on") }}
        </UiButton>
        <UiButton size="md" variant="plain" class="max-md:flex-1" @click="hide">{{ $t("push.later") }}</UiButton>
      </div>
    </div>
  </div>
</template>
