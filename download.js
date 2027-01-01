// Both the standalone editor and the Collection can download plain-text lessons.
function downloadReading({ title, pairs }) {
  const safeTitle = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim();
  let name = Array.from(safeTitle).slice(0, 60).join("").replace(/[. ]+$/, "");
  if (!name || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)) {
    name = "bilingual-lesson";
  }
  const file = new Blob(["# ", title, "\n\n", pairs], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
