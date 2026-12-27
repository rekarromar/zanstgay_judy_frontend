<!-- <CertificateCard name="ئاکۆ ئەحمەد" title="قۆناغی یەکەم" serial="JD-1-0042" /> → the certificate; always white. `small` hides the smallest texts -->
<script setup lang="ts">
const { small = false } = defineProps<{
  name: string;
  title: string;
  description?: string;
  serial: string;
  signature?: string;
  small?: boolean;
}>();
const size = computed(() => (small ? { w: 302, h: 223, logo: 60 } : { w: 520, h: 385, logo: 104 }));

// Corner star around a point; the same star as UiStar.
function star(x: number, y: number, r: number) {
  return Array.from({ length: 16 }, (_, i) => {
    const length = i % 2 ? r * 0.78 : r;
    return `${(x + length * Math.sin((i * Math.PI) / 8)).toFixed(1)},${(y - length * Math.cos((i * Math.PI) / 8)).toFixed(1)}`;
  }).join(" ");
}
const inset = computed(() => (small ? 7 : 12.1));
const corners = computed(() =>
  [inset.value, size.value.w - inset.value].flatMap((x) =>
    [inset.value, size.value.h - inset.value].map((y) => [x, y] as const),
  ),
);
</script>

<template>
  <svg
    class="block h-auto w-full"
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="`0 0 ${size.w} ${size.h}`"
    direction="rtl"
    text-anchor="middle"
    font-family="Astana Uni"
    role="img"
    :aria-label="$t('certificates.of', { name, title })"
  >
    <rect
      x="1"
      y="1"
      :width="size.w - 2"
      :height="size.h - 2"
      :rx="small ? 9 : 13.4"
      fill="#fff"
      stroke="#C2934F"
      stroke-width="2"
    />
    <path
      v-if="small"
      d="M72.500 216V110C72.500 55 111.800 24.500 151 15C190.200 24.500 229.500 55 229.500 110V216Z"
      fill="#F3F5F8"
    />
    <path
      v-else
      d="M124.800 372.900V189.200C124.800 95.100 192.400 43.200 260 27C327.600 43.200 395.200 95.100 395.200 189.200V372.900Z"
      fill="#F3F5F8"
    />
    <rect
      :x="inset"
      :y="inset"
      :width="size.w - inset * 2"
      :height="size.h - inset * 2"
      fill="none"
      stroke="#C2934F"
      stroke-opacity=".7"
    />
    <template v-for="[x, y] in corners" :key="`${x}-${y}`">
      <polygon :points="star(x, y, small ? 8.5 : 12.5)" fill="#fff" />
      <polygon :points="star(x, y, small ? 6 : 8.9)" fill="#C2934F" />
    </template>
    <image
      href="/art/judi-logo.svg"
      :x="(size.w - (small ? 96 : 104)) / 2"
      :y="small ? 28 : 53"
      :width="small ? 96 : 104"
      :height="small ? 82 : 90"
    />
    <template v-if="small">
      <text x="151" y="127.500" font-size="12" font-weight="600" fill="#2F2C28">
        {{ $t("certificates.completion") }}
      </text>
      <text x="151" y="156" font-size="18.700" font-weight="700" fill="#3A5574">{{ name }}</text>
      <text x="151" y="179" font-size="11" fill="#665F56">{{ $t("certificates.for", { title }) }}</text>
      <polygon :points="star(151, 194, 6)" fill="#C2934F" />
    </template>
    <template v-else>
      <text x="260" y="171" font-size="20.800" font-weight="600" fill="#2F2C28">
        {{ $t("certificates.completion") }}
      </text>
      <text x="260" y="200" font-size="13" fill="#665F56">{{ $t("certificates.given") }}</text>
      <text x="260" y="249" font-size="32.200" font-weight="700" fill="#3A5574">{{ name }}</text>
      <text x="260" y="277" font-size="12" fill="#665F56">
        {{ $t("certificates.for", { title: description ? `${title}، ${description}` : title }) }}
      </text>
      <line x1="374" x2="484" y1="306" y2="306" stroke="#8F8578" />
      <text x="429" y="323" font-size="12" fill="#665F56">{{ signature || $t("certificates.signature") }}</text>
      <polygon :points="star(236.5, 316, 10.5)" fill="#C2934F" />
      <text x="68" y="312" font-size="12" font-weight="600" fill="#2F2C28" direction="ltr">{{ serial }}</text>
      <text x="68" y="333" font-size="12" fill="#665F56">{{ $t("certificates.serial") }}</text>
    </template>
  </svg>
</template>
