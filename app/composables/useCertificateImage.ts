import bold from "~/assets/fonts/AstanaUni-Bold.woff2?url";
import regular from "~/assets/fonts/AstanaUni-Regular.woff2?url";
import semibold from "~/assets/fonts/AstanaUni-SemiBold.woff2?url";

// A file as a data address, so a picture can hold it.
async function dataUrl(path: string): Promise<string> {
  const blob = await (await fetch(path)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Turn the drawn certificate into a PNG on the device.
async function toBlob(svg: SVGSVGElement): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const [, , width, height] = svg.getAttribute("viewBox")!.split(" ").map(Number) as [number, number, number, number];
  copy.setAttribute("width", String(width * 4));
  copy.setAttribute("height", String(height * 4));
  const fonts = await Promise.all(
    [
      [400, regular],
      [600, semibold],
      [700, bold],
    ].map(
      async ([weight, url]) =>
        `@font-face{font-family:"Astana Uni";font-weight:${weight};src:url(${await dataUrl(url as string)})}`,
    ),
  );
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = fonts.join("");
  copy.prepend(style);
  for (const image of copy.querySelectorAll("image"))
    image.setAttribute("href", await dataUrl(image.getAttribute("href")!));

  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await picture.decode();
  // Fonts inside a picture may need one more moment.
  await new Promise((resolve) => setTimeout(resolve, 150));
  const canvas = document.createElement("canvas");
  canvas.width = width * 4;
  canvas.height = height * 4;
  canvas.getContext("2d")!.drawImage(picture, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/png"),
  );
}

// Download or share a certificate. `root` holds the large certificate.
export function useCertificateImage() {
  const { run, busy } = useAction();
  const { t } = useI18n();
  const share = useShare();
  const download = (root: HTMLElement | null, serial: string) =>
    run(async () => {
      const url = URL.createObjectURL(await toBlob(root!.querySelector("svg")!));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${serial}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    });
  const send = (title: string, serial: string) => share(t("certificates.share", { title }), `/certificates/${serial}`);
  return { download, send, busy };
}
