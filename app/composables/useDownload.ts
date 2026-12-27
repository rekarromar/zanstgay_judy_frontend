// Save a file of the API on the device; the session is renewed first when needed.
export function useDownload() {
  const api = useApi();
  const { run, busy } = useAction();
  const download = (path: string, name: string) =>
    run(async () => {
      await api.get("/me");
      const link = document.createElement("a");
      link.href = `/api/v1${path}`;
      link.download = name;
      link.click();
    });
  return { download, busy };
}
