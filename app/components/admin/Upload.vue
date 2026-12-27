<!-- <AdminUpload v-model="path" label="فایل" accept="application/pdf" /> → sends a file and keeps its address -->
<script setup lang="ts">
const { accept = "application/pdf" } = defineProps<{ label: string; accept?: string }>();
const path = defineModel<string | null>();
const api = useApi();
const { run, busy } = useAction();
const name = ref("");

async function send(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const body = new FormData();
  body.append("file", file);
  const sent = await run(() => api.post<{ path: string }>("/admin/files", body));
  if (sent) [path.value, name.value] = [sent.path, file.name];
  input.value = "";
}
</script>

<template>
  <UiField small :label="label">
    <label
      class="flex h-[45px] cursor-pointer items-center gap-2.5 rounded-[10px] border border-field bg-card px-3.5 text-[15px] has-focus-visible:border-acc has-focus-visible:ring-1 has-focus-visible:ring-acc"
    >
      <Icon
        :name="busy ? 'lucide:loader-circle' : 'lucide:upload'"
        class="text-[20px]"
        :class="busy && 'animate-spin'"
      />
      <span class="min-w-0 flex-1 truncate" :class="!path && 'text-mut'">
        {{ name || $t(path ? "admin.file_ready" : "admin.choose_file") }}
      </span>
      <input type="file" class="sr-only" :accept="accept" :aria-label="label" :disabled="busy" @change="send" />
    </label>
  </UiField>
</template>
