// Save rows as a file for a spreadsheet. A cell that starts like a formula is kept as text.
export function downloadSheet(name: string, rows: unknown[][]) {
  const cell = (value: unknown) =>
    `"${String(value ?? "")
      .replace(/^([=+\-@\t\r])/, "'$1")
      .replaceAll('"', '""')}"`;
  const text = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` }).click();
  URL.revokeObjectURL(url);
}
