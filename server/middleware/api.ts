// /api/... → NestJS, on the same origin.
export default defineEventHandler((event) => {
  if (!/^\/api(?=\/|\?|$)/.test(event.path)) return;
  const backend = (useRuntimeConfig(event).backendUrl as string).replace(/\/$/, "");
  return proxyRequest(event, `${backend}${event.path}`);
});
