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
  link.className = "reading-link";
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
  title.className = "reading-title";
  title.textContent = reading.title;
  link.append(cover, title);
  item.append(link, createReadingOptions(reading));
  return item;
}

function createReadingOptions(reading) {
  const options = document.querySelector("#card-options").content.firstElementChild.cloneNode(true);
  const toggle = options.querySelector("summary");
  toggle.setAttribute("aria-label", "Reading options for " + reading.title);
  options.ontoggle = () => {
    if (options.open) positionMenu(options);
  };
  options.querySelector("a").href = readerLink(reading) + "&edit=1";
  options.querySelector(".export-reading").onclick = async () => {
    const notice = document.querySelector("#action-error");
    notice.hidden = true;
    options.open = false;
    toggle.focus();
    try {
      const current = await getReading(reading.id);
      if (!current) throw new Error("Reading not found.");
      downloadReading(current);
    } catch (error) {
      console.error(error);
      notice.textContent = "Unable to export this reading. Reload the library and try again.";
      notice.hidden = false;
      notice.scrollIntoView({ block: "nearest" });
    }
  };
  options.querySelector(".delete-reading").onclick = () => {
    options.open = false;
    toggle.focus();
    confirmRemoval(reading, toggle);
  };
  return options;
}

// The Collection clips its decorative scenery. Keep the menu within both
// the viewport and the Collection without changing the gallery layout.
function positionMenu(options) {
  const menu = options.querySelector(".reading-menu");
  const trigger = options.querySelector("summary").getBoundingClientRect();
  const bounds = document.querySelector(".collection").getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const left = trigger.left + (trigger.width - menu.offsetWidth) / 2;
  const clamped = Math.max(8, Math.min(left, width - menu.offsetWidth - 8));
  menu.style.left = (clamped - trigger.left) + "px";
  const below = Math.min(innerHeight, bounds.bottom) - trigger.bottom - 15;
  const above = trigger.top - Math.max(0, bounds.top) - 15;
  const flip = below < menu.scrollHeight + 2 && above > below;
  menu.classList.toggle("above", flip);
  menu.style.maxHeight = Math.max(44, flip ? above : below) + "px";
}

function repositionOpenMenu() {
  const open = document.querySelector(".card-options[open]");
  if (open) positionMenu(open);
}
window.addEventListener("resize", repositionOpenMenu);
window.addEventListener("scroll", repositionOpenMenu, { passive: true });

function closeOptions(event) {
  const open = document.querySelector(".card-options[open]");
  if (!open || open.contains(event.target)) return;
  open.open = false;
}

document.addEventListener("click", closeOptions);
document.addEventListener("focusin", closeOptions);
document.addEventListener("keydown", event => {
  const open = document.querySelector(".card-options[open]");
  if (event.key === "Escape" && open) {
    open.open = false;
    open.querySelector("summary").focus();
  }
});

const deleteDialog = document.querySelector("#delete-dialog");
const confirmDelete = document.querySelector("#confirm-delete");
deleteDialog.querySelector("button").onclick = () => deleteDialog.close();
deleteDialog.oncancel = event => {
  if (confirmDelete.disabled) event.preventDefault();
};

function confirmRemoval(reading, toggle) {
  const list = toggle.closest("ul");
  const index = Array.from(list.children).indexOf(toggle.closest("li"));
  const errorMessage = deleteDialog.querySelector('[role="alert"]');
  errorMessage.textContent = "";
  deleteDialog.querySelector("strong").textContent = reading.title;
  confirmDelete.onclick = async () => {
    const buttons = deleteDialog.querySelectorAll("button");
    buttons.forEach(button => button.disabled = true);
    try {
      await deleteReading(reading.id);
      await loadCollection();
      deleteDialog.close();
      const cards = list.closest("[hidden]") ? [] : list.querySelectorAll("summary");
      const next = cards[index] || cards[index - 1] || document.querySelector("#readings summary");
      (next || search).focus();
    } catch (error) {
      console.error(error);
      errorMessage.textContent = "Could not delete this reading. Please try again.";
    } finally {
      buttons.forEach(button => button.disabled = false);
    }
  };
  deleteDialog.showModal();
}

function normalize(text) {
  return text.normalize().trim().toLowerCase().replace(/\s+/g, " ");
}

function filterReadings() {
  const open = document.querySelector(".card-options[open]");
  if (open) open.open = false;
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
