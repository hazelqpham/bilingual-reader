const SAMPLE=`Thông điệp đầu tiên | First Message
từ | from
Đức Trinh Nữ Maria | the Virgin Mary

Thứ Hai, | Monday,
ngày 8 tháng 11 năm 2010 | November 8th, 2010
lúc 15 giờ 30 | @ 15:30

Được tiếp nhận | Received
thứ Hai | Monday
ngày 8 | 8th
tháng 11 | November
năm 2010 | 2010
lúc 3 giờ 30 chiều | 3.30pm
sau khi | after
đọc | saying
chuỗi Mân Côi | the Rosary
tại nhà | at Home

(Loan báo | (Announcing
những lời tiên tri trong tương lai | the future prophecies
vẫn còn | still
sẽ được tiếp nhận | to be received
bởi | by
người nhận thị kiến riêng tư, | private visionary,
người mà | who
hoàn toàn không biết | had no idea
về điều mà | as to what
bà ấy | she
đang được yêu cầu | was being asked
làm | to do
vào thời điểm ấy.) | at this point.)`;
const el=id=>document.getElementById(id);let mode='both';
const params = new URLSearchParams(location.search);
const libraryMode = params.has("id") || params.get("new") === "1";
let state = { title: "", pairs: "" };
if (!libraryMode) {
  state = { title: "First Message from the Virgin Mary", pairs: SAMPLE };
  try {
    const saved = JSON.parse(localStorage.getItem("bilingual-reader-v1"));
    if (typeof saved?.title === "string" && typeof saved.pairs === "string") state = saved;
  } catch {
    // Leave the original value untouched if the browser cannot read it.
  }
}
function parse(s){return s.trim().split(/\n\s*\n/).map(block=>block.split('\n').map(line=>{let parts=line.split(/\s*\|\s*/);if(parts.length<2)parts=line.split('\t');if(parts.length<2)return null;return [parts.shift().trim(),parts.join(' | ').trim()]}).filter(Boolean)).filter(block=>block.length);}
const studyModes = ['both', 'hide-en', 'hide-vi', 'practice'];
const passages = el('passages');

function setMode(nextMode) {
  mode = nextMode;
  const practicing = mode === 'practice';
  reader.classList.toggle('hidden-en', mode === 'hide-en' || practicing);
  reader.classList.toggle('hidden-vi', mode === 'hide-vi');
  reader.classList.toggle('clickable', practicing);
  el('practice-hint').hidden = !practicing;

  studyModes.forEach(id => el(id).setAttribute('aria-pressed', String(id === mode)));
  reader.querySelectorAll('.pair').forEach(pair => {
    pair.classList.remove('revealed');
    if (practicing) {
      pair.tabIndex = 0;
      pair.setAttribute('role', 'button');
      pair.setAttribute('aria-expanded', 'false');
    } else {
      pair.removeAttribute('tabindex');
      pair.removeAttribute('role');
      pair.removeAttribute('aria-expanded');
    }
  });
}

function render() {
  el('lesson-title').textContent = state.title;
  passages.replaceChildren();

  parse(state.pairs).forEach(block => {
    const paragraph = document.createElement('section');
    paragraph.className = 'paragraph';

    block.forEach(([vi, en]) => {
      const pair = document.createElement('div');
      pair.className = 'pair';
      const vietnamese = document.createElement('span');
      vietnamese.className = 'vi';
      vietnamese.lang = 'vi';
      // Compose pasted tone marks for display without changing the saved lesson.
      vietnamese.textContent = vi.normalize("NFC");
      const english = document.createElement('span');
      english.className = 'en';
      english.textContent = en;
      pair.append(vietnamese, english);

      function reveal() {
        const revealed = pair.classList.toggle('revealed');
        pair.setAttribute('aria-expanded', String(revealed));
      }

      pair.addEventListener('click', () => {
        if (mode === 'practice') reveal();
      });
      pair.addEventListener('keydown', event => {
        if (mode === 'practice' && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (!event.repeat) reveal();
        }
      });
      paragraph.append(pair);
    });
    passages.append(paragraph);
  });
  setMode(mode);
}

const editor = el("editor");
const reader = el("reader");

function showEditor(open) {
  if (open && editor.hidden) savePosition();
  editor.hidden = !open;
  el("print").disabled = open;
  reader.hidden = open;
  el("edit-toggle").setAttribute("aria-expanded", String(open));
  if (open) el("title-input").focus();
  else el("edit-toggle").focus();
}

studyModes.forEach(id => {
  el(id).onclick = () => setMode(id);
});
el("edit-toggle").onclick = () => {
  if (!editor.hidden && !el("close-editor").hidden) showEditor(false);
  else showEditor(true);
};
el("close-editor").onclick = () => showEditor(false);
el("print").onclick = () => {
  if (editor.hidden) window.print();
};

function populate() {
  el("title-input").value = state.title;
  el("pairs-input").value = state.pairs;
  const covers = Array.from(document.getElementsByName("cover"));
  const selected = covers.find(input => input.value === (state.artwork || ""));
  (selected || covers[0]).checked = true;
}

function libraryError(error) {
  reader.hidden = false;
  el("lesson-title").textContent = "Reading unavailable";
  console.error(error);
  el("library-message").textContent = "Unable to open this reading. Return to the Collection and try again.";
}

let progressTimer;
let progressEnabled = false;

function firstVisible() {
  const panel = passages.getBoundingClientRect();
  return Array.from(passages.children).findIndex(paragraph => {
    const rect = paragraph.getBoundingClientRect();
    return rect.bottom > panel.top + 1 && rect.top < panel.bottom;
  });
}

// A wider panel may wrap the final paragraphs into fewer lines.
// Leave just enough scroll space to keep the same paragraph at the top.
function restoreParagraph(index, fraction = 0) {
  const paragraph = passages.children[index];
  passages.style.removeProperty("--tail");
  if (!paragraph || (index === 0 && fraction <= 0)) {
    passages.scrollTop = 0;
    return;
  }
  const target = passages.scrollTop + paragraph.getBoundingClientRect().top
    - passages.getBoundingClientRect().top + fraction * paragraph.offsetHeight;
  const extra = Math.ceil(target + passages.clientHeight - passages.scrollHeight);
  if (extra > 0) passages.style.setProperty("--tail", extra + "px");
  passages.scrollTop = target;
}

function savePosition() {
  clearTimeout(progressTimer);
  if (!progressEnabled || !state.id) return;
  const position = firstVisible();
  if (position < 0 || position === state.readingPosition) return;
  const previous = state.readingPosition;
  state.readingPosition = position;
  updateReading(state.id, { readingPosition: position }).catch(error => {
    if (state.readingPosition === position) state.readingPosition = previous;
    console.error(error);
    el("library-message").textContent = "Could not save your reading position.";
  });
}

async function openLibraryReader() {
  try {
    await libraryReady;
    if (params.has("id")) {
      state = await updateReading(params.get("id"), { lastOpenedAt: Date.now() });
      el("reader").hidden = false;
      render();
      await document.fonts.ready;
      if (state.readingPosition > 0) {
        restoreParagraph(state.readingPosition);
      }
      progressEnabled = true;
    } else {
      el("editor").querySelector("h2").textContent = "Add reading";
      el("close-editor").hidden = true;
      showEditor(true);
    }
    populate();
    el("edit-toggle").disabled = false;
    el("save").disabled = false;
  } catch (error) {
    libraryError(error);
  }
}

if (libraryMode) {
  passages.addEventListener("scroll", () => {
    clearTimeout(progressTimer);
    progressTimer = setTimeout(savePosition, 300);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) savePosition();
  });
  window.addEventListener("pagehide", savePosition);
  el("cover-field").hidden = false;
  el("reader").hidden = true;
  el("edit-toggle").disabled = true;
  el("save").disabled = true;
  // Only library links need IndexedDB. Standalone lessons still work offline.
  const script = document.createElement("script");
  script.src = "library.js";
  script.onload = openLibraryReader;
  script.onerror = libraryError;
  document.head.append(script);
} else {
  populate();
  render();
}

el("save").onclick = async () => {
  const pairs = el("pairs-input").value;
  if (!parse(pairs).length) {
    el("status").textContent = "Add at least one Vietnamese | English pair.";
    return;
  }
  const title = el("title-input").value.trim() || "Bilingual lesson";
  if (libraryMode && state.id && pairs !== state.pairs &&
      !confirm("Replace the saved bilingual text and reset reading progress?")) return;
  const resume = pairs === state.pairs ? state.readingPosition : 0;
  el("save").disabled = true;
  try {
    if (libraryMode) {
      clearTimeout(progressTimer);
      const changes = { title, pairs, artwork: document.querySelector('input[name="cover"]:checked').value || null };
      if (state.id) {
        state = await updateReading(state.id, changes);
      } else {
        state = await createReading(changes);
        // A refresh now reopens the saved record instead of a blank editor.
        history.replaceState(null, "", "?id=" + encodeURIComponent(state.id));
        el("editor").querySelector("h2").textContent = "Edit lesson";
      }
      el("reader").hidden = false;
      progressEnabled = true;
      el("library-message").textContent = "Saved to your library.";
    } else {
      const lesson = { title, pairs: pairs.trim() };
      localStorage.setItem("bilingual-reader-v1", JSON.stringify(lesson));
      state = lesson;
    }
    render();
    el("status").textContent = "Saved on this device. Preview above updated.";
    el("close-editor").hidden = false;
    showEditor(false);
    restoreParagraph(resume);
    setTimeout(() => { el("library-message").textContent = ""; }, 3000);
  } catch (error) {
    console.error(error);
    el("status").textContent = "Save failed. Download your lesson as a backup and try again.";
  } finally {
    el("save").disabled = false;
  }
};
el('export').onclick=()=>{const content=`# ${el('title-input').value}\n\n${el('pairs-input').value}`;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download='bilingual-lesson.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
el('import').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;let txt=await file.text();if(txt.startsWith('# ')){const split=txt.indexOf('\n');el('title-input').value=txt.slice(2,split);txt=txt.slice(split+1).trim();}el('pairs-input').value=txt;el('status').textContent='Imported. Click Save lesson to update the reader.';e.target.value='';};
el('restore').onclick=()=>{el('title-input').value='First Message from the Virgin Mary';el('pairs-input').value=SAMPLE;el('status').textContent='Example loaded in editor. Click Save lesson to apply.';};

// Keep the same paragraph and relative offset when the panel reflows.
const expand = el("expand");
function setFocusRoom(active) {
  const index = firstVisible();
  const paragraph = passages.children[index];
  const offset = paragraph
    ? (passages.getBoundingClientRect().top - paragraph.getBoundingClientRect().top) / paragraph.offsetHeight
    : 0;
  document.body.classList.toggle("focus-room", active);
  expand.setAttribute("aria-pressed", String(active));
  expand.title = active ? "Exit fullscreen" : "Enter fullscreen";
  expand.setAttribute("aria-label", expand.title);
  expand.querySelector("img").hidden = active;
  expand.querySelector("span").hidden = !active;
  if (paragraph) restoreParagraph(index, offset);
}

async function exitRoom() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else setFocusRoom(false);
}

expand.onclick = async () => {
  if (document.body.classList.contains("focus-room")) return exitRoom();
  setFocusRoom(true);
  if (document.fullscreenEnabled) {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Embedded browsers may allow only the in-page full-width layout.
    }
  }
};
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) setFocusRoom(false);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (!editor.hidden && !el("close-editor").hidden) showEditor(false);
  else if (document.body.classList.contains("focus-room")) exitRoom();
});

// Only the city image supplies pixels to this canvas. Draw a small moving
// band of refracted pixels, then return to the static image between waves.
function setupWater() {
  const city = el("city");
  const water = el("water");
  const context = water.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  if (!context) return;
  const size = 320;
  water.width = water.height = size;
  const center = size / 2;
  let frame = 0;
  water.hidden = !motion.matches;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    context.clearRect(0, 0, size, size);
    water.hidden = !motion.matches;
  }

  function ripple(event) {
    if (event.pointerType !== "mouse" || frame || !motion.matches ||
        !city.naturalWidth || document.body.classList.contains("focus-room")) return;
    const x = event.clientX;
    const y = event.clientY;
    const scale = Math.max(innerWidth / city.naturalWidth, innerHeight / city.naturalHeight);
    const sourceX = city.naturalWidth / 2 + (x - innerWidth / 2) / scale;
    const sourceY = city.naturalHeight / 2 + (y - innerHeight / 2) / scale;
    water.style.transform = "translate(" + (x - center) + "px," + (y - center) + "px)";
    const start = performance.now();

    function draw(now) {
      const t = Math.max(0, (now - start) / 1250);
      if (t >= 1) return stop();
      context.clearRect(0, 0, size, size);
      const wave = 12 + 117 * t;
      // Draw concentric disks outside-in so only the outer rim of each remains.
      for (let band = 25; band >= -25; band -= 2) {
        const radius = wave + band;
        if (radius <= 0) break;
        const shift = 2.6 * Math.sin(t * Math.PI) * Math.sin(band / 5) * (1 - Math.abs(band) / 25);
        const sample = (radius + shift) / scale;
        context.save();
        context.beginPath();
        context.arc(center, center, radius, 0, 2 * Math.PI);
        context.clip();
        context.drawImage(city, sourceX - sample, sourceY - sample, sample * 2, sample * 2,
          center - radius, center - radius, radius * 2, radius * 2);
        context.restore();
      }
      if (wave > 25) {
        context.save();
        context.globalCompositeOperation = "destination-out";
        context.beginPath();
        context.arc(center, center, wave - 25, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  document.addEventListener("pointermove", ripple);
  motion.addEventListener("change", stop);
  window.addEventListener("resize", stop);
  window.addEventListener("pagehide", stop);
}
setupWater();

