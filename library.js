// The Collection can wait for libraryReady before reading any records.
const libraryReady = new Promise((resolve, reject) => {
  const request = indexedDB.open("New_Jerusalem", 1);

  request.onupgradeneeded = function (event) {
    const db = request.result;

    // Keep version 1 setup separate from future upgrades.
    if (event.oldVersion < 1) {
      const store = db.createObjectStore("readings", { keyPath: "id" });
      store.createIndex("byLastOpened", "lastOpenedAt", { unique: false });
    }
  };

  request.onsuccess = function () {
    const db = request.result;

    // A previous test may have opened version 1 without creating its store.
    if (!db.objectStoreNames.contains("readings")) {
      db.close();
      reject(new Error("Missing readings store. Check the database version before upgrading."));
      return;
    }

    // Allow another tab to upgrade the database.
    db.onversionchange = function () {
      db.close();
      console.warn("The library changed in another tab. Reload this page.");
    };

    resolve(db);
  };

  request.onerror = function () {
    reject(request.error);
  };

  request.onblocked = function () {
    console.warn("Close other Bilingual Reader tabs to allow the library upgrade.");
  };
});

libraryReady.catch(error => {
  console.error("Could not open the reading library.", error);
});

// A request may succeed before the transaction commits. Only report success
// once all operations have finished, including any follow-up writes.
async function withReadings(mode, operation) {
  const db = await libraryReady;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("readings", mode);
    const store = transaction.objectStore("readings");
    let result;
    let failure;

    function abort(error) {
      failure = error;
      transaction.abort();
    }

    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(failure || transaction.error || new Error("Library transaction aborted."));

    try {
      operation(store, value => { result = value; }, abort);
    } catch (error) {
      abort(error);
    }
  });
}

function validateReading(reading) {
  const { title, pairs, artwork, lastOpenedAt, readingPosition } = reading;
  if (typeof title !== "string" || !title.trim()) throw new TypeError("A title is required.");
  if (typeof pairs !== "string" || !pairs.trim()) throw new TypeError("Bilingual text is required.");
  if (artwork !== null && (typeof artwork !== "string" || !/^[\w-]+\.(jpg|jpeg|png|webp|svg)$/i.test(artwork))) {
    throw new TypeError("Artwork must be an image filename.");
  }
  if (lastOpenedAt !== null && (!Number.isSafeInteger(lastOpenedAt) || lastOpenedAt < 0)) {
    throw new TypeError("Invalid opening time.");
  }
  if (!Number.isSafeInteger(readingPosition) || readingPosition < 0) {
    throw new TypeError("Invalid paragraph position.");
  }
}

async function createReading({ title, pairs, artwork = null }) {
  const reading = {
    id: crypto.randomUUID(),
    title,
    pairs,
    artwork,
    lastOpenedAt: null,
    readingPosition: 0
  };
  validateReading(reading);
  return withReadings("readwrite", (store, finish) => {
    store.add(reading);
    finish(reading);
  });
}

// IndexedDB also accepts key ranges. Single-reading operations must
// never match several records, especially when deleting.
function requireReadingId(id) {
  if (typeof id !== "string" || !id.trim()) throw new TypeError("A reading ID is required.");
}

async function getReading(id) {
  requireReadingId(id);
  return withReadings("readonly", (store, finish) => {
    const request = store.get(id);
    request.onsuccess = () => finish(request.result);
  });
}

function getAllReadings() {
  return withReadings("readonly", (store, finish) => {
    const request = store.getAll();
    request.onsuccess = () => finish(request.result);
  });
}

async function updateReading(id, changes) {
  requireReadingId(id);
  const fields = ["title", "pairs", "artwork", "lastOpenedAt", "readingPosition"];
  const patch = { ...changes };
  if (Object.keys(patch).some(key => !fields.includes(key))) {
    throw new TypeError("Only editable reading fields can be updated.");
  }

  // Read and write in one transaction so a progress update from another
  // tab cannot accidentally overwrite a title or text edit.
  return withReadings("readwrite", (store, finish, abort) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const current = request.result;
      if (!current) return abort(new Error("Reading not found."));
      const updated = { ...current, ...patch };
      if (updated.pairs !== current.pairs && !("readingPosition" in patch)) {
        updated.readingPosition = 0;
      }
      try {
        validateReading(updated);
        store.put(updated);
        finish(updated);
      } catch (error) {
        abort(error);
      }
    };
  });
}

async function deleteReading(id) {
  requireReadingId(id);
  return withReadings("readwrite", store => {
    store.delete(id);
  });
}

function getRecentReadings() {
  return withReadings("readonly", (store, finish) => {
    const recent = [];
    const request = store.index("byLastOpened").openCursor(null, "prev");
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) recent.push(cursor.value);
      if (cursor && recent.length < 5) cursor.continue();
      else finish(recent);
    };
  });
}

// Copy the original reader's single lesson once. Never write to its key.
async function migrateLegacyLesson() {
  const raw = localStorage.getItem("bilingual-reader-v1");
  if (raw === null) return "empty";

  const { title, pairs } = JSON.parse(raw);
  const reading = {
    id: "legacy-bilingual-reader-v1",
    title,
    pairs,
    artwork: null,
    lastOpenedAt: null,
    readingPosition: 0
  };
  validateReading(reading);

  // Remember which source was imported without storing another copy of its text.
  const marker = "New_Jerusalem:legacy-import-v1";
  const source = new TextEncoder().encode(JSON.stringify([title, pairs]));
  const digest = await crypto.subtle.digest("SHA-256", source);
  const fingerprint = Array.from(new Uint8Array(digest)).join("-");
  const previous = localStorage.getItem(marker);
  if (previous !== null) return previous === fingerprint ? "complete" : "changed";

  // A fixed ID makes retries safe even if a tab closes after the commit
  // but before the marker is saved. Never replace an existing reading.
  const status = await withReadings("readwrite", (store, finish) => {
    const lookup = store.get(reading.id);
    lookup.onsuccess = () => {
      const existing = lookup.result;
      if (existing) {
        const matches = existing.title === title && existing.pairs === pairs;
        finish(matches ? "recovered" : "changed");
        return;
      }
      store.add(reading);
      finish("imported");
    };
  });

  if (status === "changed") return status;
  const saved = await getReading(reading.id);
  if (!saved || saved.title !== title || saved.pairs !== pairs) {
    throw new Error("Could not verify the imported lesson.");
  }
  // Keep this receipt even if the user later deletes the imported reading.
  localStorage.setItem(marker, fingerprint);
  return status;
}

// A backup has its own format version, independent of the IndexedDB version.
async function exportLibrary() {
  return JSON.stringify({
    format: "New_Jerusalem",
    version: 1,
    readings: await getAllReadings()
  }, null, 2);
}

async function previewRestore(text) {
  const backup = JSON.parse(text);
  if (backup?.format !== "New_Jerusalem" || backup.version !== 1 || !Array.isArray(backup.readings)) {
    throw new TypeError("Unsupported library backup.");
  }

  const existing = new Set((await getAllReadings()).map(reading => reading.id));
  const seen = new Set();
  const additions = [];
  for (const { id, title, pairs, artwork, lastOpenedAt, readingPosition } of backup.readings) {
    // Only restore known fields. Check every record before opening a write transaction.
    const reading = { id, title, pairs, artwork, lastOpenedAt, readingPosition };
    requireReadingId(id);
    encodeURIComponent(id); // The reader must be able to use this ID in its URL.
    validateReading(reading);
    if (seen.has(id)) throw new TypeError("Duplicate ID in backup.");
    seen.add(id);
    if (!existing.has(id)) additions.push(reading);
  }
  return { additions, skipped: seen.size - additions.length };
}

function restoreReadings(additions) {
  // If another tab inserted a matching ID after preview, add() aborts
  // the whole batch instead of overwriting that tab's changes.
  return withReadings("readwrite", store => {
    for (const reading of additions) store.add(reading);
  });
}
