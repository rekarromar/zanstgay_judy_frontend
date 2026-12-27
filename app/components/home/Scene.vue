<!-- <HomeScene :play="play" /> → sky, gate and mountains of the first page; they move and light up with the mouse -->
<script setup lang="ts">
const { play } = defineProps<{ play: boolean }>();
const { dark } = useTheme();
const motion = usePreferredReducedMotion();
const { width: screen } = useWindowSize();

const box = ref<HTMLElement | null>(null);
// The same picture, but written into the page, so its layers can move.
const live = ref("");
const OPENING_MS = 5600;
const GOLD = "#FFCB6B";

// How far each layer moves, in pixels: near things move more.
const RIDGE_MOVES = [8, 16, 26, 38];
const ARCH_MOVES = [5, 11, 18, 26];

const size = computed(() => (screen.value < 768 ? "mobile" : screen.value < 1200 ? "tablet" : "desktop"));
const file = computed(() => `/art/index-${size.value}${dark.value ? "-dark" : ""}.svg`);

let scene: ReturnType<typeof readScene> | null = null;
let frame = 0;
// Where the mouse is, and where the light is now; the light follows softly.
const goal = { x: 0, y: 0, on: 0 };
const now = { x: 0, y: 0, on: 0, wave: 0 };

async function load() {
  const path = file.value;
  const text = await $fetch<string>(path, { responseType: "text" }).catch(() => "");
  if (!text || path !== file.value) return;
  // The animations of the opening stay in the picture file.
  live.value = text
    .replace(/<style>.*?<\/style>/s, "")
    .replace(/<svg id="play"/, '<svg preserveAspectRatio="xMidYMax slice" class="size-full"');
  await nextTick();
  const svg = box.value?.querySelector("svg");
  scene = svg ? readScene(svg) : null;
  draw();
}

// A round light, placed later by `draw`.
function addLight(svg: SVGSVGElement, id: string) {
  svg.insertAdjacentHTML(
    "afterbegin",
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse"><stop stop-color="${GOLD}"/><stop offset=".45" stop-color="${GOLD}" stop-opacity=".55"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>`,
  );
  return svg.querySelector(`#${id}`)!;
}

// A golden copy of a line; only the part under the light is seen.
function goldCopy(line: Element, light: string, width: string) {
  const copy = line.cloneNode() as Element;
  copy.setAttribute("stroke", `url(#${light})`);
  copy.setAttribute("stroke-opacity", "1");
  copy.setAttribute("stroke-width", width);
  copy.setAttribute("fill", "none");
  // Open at the bottom, so no line shows under the gate.
  if (light === "hero-line-light") copy.setAttribute("d", line.getAttribute("d")!.replace(/Z\s*$/i, ""));
  line.after(copy);
  return copy;
}

// Find the moving parts of the picture.
function readScene(svg: SVGSVGElement) {
  const { width, height } = svg.viewBox.baseVal;
  const lineLight = addLight(svg, "hero-line-light");
  const patternLight = addLight(svg, "hero-pattern-light");
  const sunLight = addLight(svg, "hero-sun-light");

  const pattern = svg.querySelector(".aArches > g")!;
  const patternLine = pattern.querySelector("path")!;
  // The pattern is drawn small and enlarged, so its light needs the same change of place and size.
  const [px = 0, py = 0, scale = 1] = (patternLine.getAttribute("transform")?.match(/-?[\d.]+/g) ?? []).map(Number);
  const gold = [goldCopy(patternLine, "hero-pattern-light", "0.9")];

  const arches = [...svg.querySelectorAll(".aArches > path")].map((line) => {
    const copy = goldCopy(line, "hero-line-light", "2.4");
    gold.push(copy);
    return [line, copy];
  });

  const glow = svg.querySelector(".aGlow")!;
  glow.insertAdjacentHTML(
    "beforeend",
    `<rect class="hero-sun" width="${width}" height="${height}" fill="url(#hero-sun-light)" opacity="0"/>`,
  );
  return {
    svg,
    width,
    height,
    gold,
    arches: arches.map((lines, i) => (i ? lines : [...lines, pattern])),
    ridges: [...svg.querySelectorAll(".aMountains > g")],
    stars: svg.querySelector(".aStars")!,
    sun: glow.querySelector(".hero-sun")!,
    // The lit edge of the first mountain.
    edge: svg.querySelector(".aLayer1 radialGradient")!,
    edgeStart: svg.querySelector(".aLayer1 radialGradient")!.getAttribute("gradientTransform")!,
    lineLight,
    patternLight,
    sunLight,
    patternAt: { x: px, y: py, scale },
  };
}

function placeLight(light: Element, x: number, y: number, r: number) {
  light.setAttribute("cx", String(x));
  light.setAttribute("cy", String(y));
  light.setAttribute("r", String(r));
}

function draw() {
  if (!scene) return;
  const { width, height, patternAt: at } = scene;
  // From -1 at one side to 1 at the other.
  const side = (now.x / width - 0.5) * 2 * now.on;
  const down = (now.y / height - 0.5) * 2 * now.on;

  scene.ridges.forEach((ridge, i) => {
    const move = -side * RIDGE_MOVES[i]!;
    // A little wider, so no gap shows at the edge.
    const wide = 1 + (2 * Math.abs(move)) / width;
    ridge.setAttribute(
      "transform",
      `translate(${width / 2 + move} ${Math.max(0, -down) * (i + 1) * 3}) scale(${wide} 1) translate(${-width / 2} 0)`,
    );
  });
  scene.arches.forEach((lines, i) => {
    for (const line of lines)
      line.setAttribute("transform", `translate(${side * ARCH_MOVES[i]!} ${down * ARCH_MOVES[i]! * 0.5})`);
  });
  scene.stars.setAttribute("transform", `translate(${side * -10} ${down * -6})`);

  // A press sends the light out in a wave.
  const r = Math.min(width, 900) * (0.3 + 0.9 * now.wave);
  placeLight(scene.lineLight, now.x, now.y, r);
  placeLight(scene.patternLight, (now.x - at.x) / at.scale, (now.y - at.y) / at.scale, r / at.scale);
  for (const line of scene.gold) line.setAttribute("opacity", String(now.on));

  // The sun stays behind the mountains and wakes up when the mouse comes down.
  const low = Math.min(1, Math.max(0, (now.y / height - 0.45) / 0.25));
  placeLight(scene.sunLight, now.x, Math.max(now.y, height * 0.7), Math.min(width, 900) * 0.26);
  scene.sun.setAttribute("opacity", String(now.on * low * 0.8));
  const [x = 0, ...rest] = (scene.edgeStart.match(/-?[\d.]+/g) ?? []).map(Number);
  scene.edge.setAttribute(
    "gradientTransform",
    `translate(${x + (now.x - x) * now.on} ${rest[0]}) scale(${rest[1]} ${rest[2]})`,
  );
}

// Come closer to the mouse in every frame, and rest when it is reached.
function step() {
  const keys = ["x", "y", "on"] as const;
  for (const key of keys) now[key] += (goal[key] - now[key]) * 0.09;
  now.wave *= 0.95;
  draw();
  const far = keys.some((key) => Math.abs(goal[key] - now[key]) > (key === "on" ? 0.004 : 0.4)) || now.wave > 0.01;
  frame = far ? requestAnimationFrame(step) : 0;
}

function follow(event: PointerEvent) {
  if (!scene || !box.value) return;
  const rect = box.value.getBoundingClientRect();
  const inside = event.clientY >= rect.top && event.clientY <= rect.bottom;
  if (inside) {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(scene.svg.getScreenCTM()!.inverse());
    goal.x = point.x;
    goal.y = point.y;
    // The light appears at the mouse, it does not fly in from a corner.
    if (now.on < 0.02) Object.assign(now, { x: point.x, y: point.y });
    if (event.type === "pointerdown") {
      now.wave = 1;
      now.on = Math.max(now.on, 0.8);
    }
  }
  goal.on = inside ? 1 : 0;
  frame ||= requestAnimationFrame(step);
}

useEventListener(["pointermove", "pointerdown"], follow, { passive: true });
useEventListener("pointerout", (event: PointerEvent) => {
  // The mouse left the window, or the finger was lifted.
  if (event.relatedTarget && event.pointerType === "mouse") return;
  goal.on = 0;
  if (scene) frame ||= requestAnimationFrame(step);
});

let timer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  if (motion.value === "reduce") return;
  timer = setTimeout(() => watch(file, load, { immediate: true }), play ? OPENING_MS : 0);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
});
</script>

<template>
  <div class="absolute inset-0 -z-[5] overflow-hidden" aria-hidden="true">
    <template v-if="!live">
      <picture
        v-for="mode in ['', '-dark']"
        :key="mode"
        :class="mode ? 'hidden dark:block' : 'dark:hidden'"
        class="absolute inset-0"
      >
        <source media="(width < 768px)" :srcset="`/art/index-mobile${mode}.svg${play ? '#play' : ''}`" />
        <source media="(width < 1200px)" :srcset="`/art/index-tablet${mode}.svg${play ? '#play' : ''}`" />
        <img
          :src="`/art/index-desktop${mode}.svg${play ? '#play' : ''}`"
          alt=""
          class="size-full object-cover object-bottom"
        />
      </picture>
    </template>
    <!-- Our own picture file, so it is safe to write into the page. -->
    <div v-else ref="box" class="size-full" v-html="live" />
  </div>
</template>
