<!-- <AccountPushSwitch /> → notifications of this device, on or off, with help when the browser blocks them -->
<script setup lang="ts">
const { t } = useI18n();
const { state, enable, disable } = usePush();
const { run, busy } = useAction();
const toast = useToast();
const locked = computed(() => ["loading", "unsupported", "blocked"].includes(state.value));

const change = (on: boolean) => run(async () => (on ? (await enable()) && toast.ok(t("push.done")) : disable()));
</script>

<template>
  <div class="flex items-center justify-between gap-4 border-b border-line py-4">
    <div>
      <h3 class="text-body font-semibold leading-[27px]">{{ $t("push.device") }}</h3>
      <p class="text-[15px] leading-[27px]" :class="state === 'blocked' ? 'text-gold' : 'text-mut'">
        {{ $t(`push.state.${state}`) }}
      </p>
    </div>
    <UiSwitch
      :model-value="state === 'on'"
      :disabled="locked || busy"
      :label="$t('push.device')"
      @update:model-value="change(!!$event)"
    />
  </div>
</template>
