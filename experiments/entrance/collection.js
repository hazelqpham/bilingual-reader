const search = document.querySelector("#search");
const results = document.querySelector("#results");
const historyPanel = document.querySelector("#history-panel");
let readings = [];
let recent = [];

function readerLink(reading) {
  return "../../index.html?id=" + encodeURIComponent(reading.id);
}

function createCard(reading) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = readerLink(reading);
  const cover = document.createElement("div");
  cover.className = "artwork";
  if (reading.artwork) {
    const image = document.createElement("img");
    image.alt = "";
    image.loading = "lazy";
    image.onerror = () => image.remove();
    image.src = "images/" + encodeURIComponent(reading.artwork);
    cover.append(image);
  }
  const title = document.createElement("span");
  title.textContent = reading.title;
  link.append(cover, title);
  item.append(link);
  return item;
}

function normalize(text) {
  return text.normalize().trim().toLowerCase().replace(/\s+/g, " ");
}

function filterReadings() {
  const query = normalize(search.value);
  const matches = readings.filter(reading => normalize(reading.title).includes(query));
  historyPanel.hidden = Boolean(query) || recent.length === 0;
  document.querySelector("#readings").replaceChildren(...matches.map(createCard));
  results.classList.toggle("empty", matches.length === 0);
  if (!readings.length) results.textContent = "Your library is empty. Select + to add your first reading.";
  else if (!matches.length) results.textContent = "No readings found. Try another title.";
  else results.textContent = matches.length + (matches.length === 1 ? " reading found" : " readings found");
}

async function loadCollection() {
  search.disabled = true;
  await checkMigration();
  try {
    [readings, recent] = await Promise.all([getAllReadings(), getRecentReadings()]);
    readings.sort((a, b) => a.title.localeCompare(b.title));
    if (recent.length) {
      const link = document.querySelector(".continue");
      link.href = readerLink(recent[0]);
      link.querySelector("span").textContent = recent[0].title;
      document.querySelector("#recent-panel").hidden = recent.length < 2;
      document.querySelector("#recent").replaceChildren(...recent.slice(1).map(createCard));
    }
    filterReadings();
    search.disabled = false;
  } catch (error) {
    console.error(error);
    results.classList.add("empty");
    results.textContent = "Unable to load the library. Check browser storage and reload.";
  }
}

search.addEventListener("input", filterReadings);
search.addEventListener("keydown", event => {
  if (event.key === "Escape" && search.value) {
    search.value = "";
    filterReadings();
  }
});
window.addEventListener("pageshow", loadCollection);

// Also check when returning from the original reader via browser history.
async function checkMigration() {
  const notice = document.querySelector("#migration-notice");
  notice.hidden = true;
  try {
    const status = await migrateLegacyLesson();
    if (status !== "changed") return;
    notice.textContent = "The original reader has different text. Both copies were left untouched. Use Download lesson in the original reader to back up its version.";
  } catch (error) {
    console.error("Legacy lesson migration failed.", error);
    notice.textContent = "Could not confirm the lesson import. Your original data was left untouched. Back it up in the original reader before retrying.";
  }
  notice.hidden = false;
}

// Let the browser handle navigation and retain the fresco snapshot.
// GSAP eases the native circular clip, which can also run on its own.
window.addEventListener("pagereveal", event => {
  if (!event.viewTransition || !window.gsap) return;
  event.viewTransition.ready.then(() => {
    const reveal = document.getAnimations().find(animation => animation.animationName === "reveal");
    if (!reveal) return;
    const duration = reveal.effect.getTiming().duration;
    reveal.pause();
    gsap.to(reveal, {
      currentTime: duration,
      duration: duration / 1000,
      ease: "power2.inOut",
      onComplete: () => reveal.finish()
    });
  }).catch(() => {}); // Navigation can interrupt the transition before it starts.
});

window.addEventListener("pageswap", event => event.viewTransition?.skipTransition());

const download = document.querySelector("#download-library");
const choose = document.querySelector("#choose-backup");
const fileInput = document.querySelector("#backup-file");
const backupStatus = document.querySelector("#backup-status");
const actions = document.querySelector("#restore-actions");
let pendingReadings = [];

download.onclick = async () => {
  download.disabled = true;
  try {
    const file = new Blob([await exportLibrary()], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "New-Jerusalem-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    if (actions.hidden) backupStatus.textContent = "Backup requested. Check your browser downloads.";
  } catch (error) {
    console.error(error);
    backupStatus.textContent = "Could not create a backup. Check browser storage and try again.";
  } finally {
    download.disabled = false;
  }
};

function clearPreview() {
  pendingReadings = [];
  actions.hidden = true;
  download.disabled = false;
  backupStatus.textContent = "";
}

choose.onclick = () => fileInput.click();
fileInput.onchange = async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  clearPreview();
  choose.disabled = true;
  download.disabled = true;
  try {
    const { additions, skipped } = await previewRestore(await file.text());
    pendingReadings = additions;
    backupStatus.textContent = file.name + " — " + additions.length + " to add, " + skipped + " already in your library.";
    actions.hidden = additions.length === 0;
  } catch (error) {
    console.error(error);
    backupStatus.textContent = "Unable to read this backup. Choose a valid New Jerusalem JSON file. Nothing was imported.";
  } finally {
    choose.disabled = false;
    download.disabled = !actions.hidden;
  }
};

document.querySelector("#cancel-restore").onclick = () => {
  clearPreview();
  choose.focus();
};

document.querySelector("#restore-library").onclick = async () => {
  const count = pendingReadings.length;
  if (!count) return;
  actions.hidden = true;
  choose.disabled = true;
  backupStatus.textContent = "Restoring…";
  try {
    await restoreReadings(pendingReadings);
    search.value = "";
    await loadCollection();
    backupStatus.textContent = count + (count === 1 ? " reading restored." : " readings restored.");
  } catch (error) {
    console.error(error);
    backupStatus.textContent = "Restore failed. Nothing was added. Check available storage and choose the file again.";
  } finally {
    pendingReadings = [];
    choose.disabled = false;
    download.disabled = false;
    choose.focus();
  }
};
