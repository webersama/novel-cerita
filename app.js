const bookElement = document.getElementById("book");
const pageCounter = document.getElementById("pageCounter");
const toast = document.getElementById("toast");
const saveStatus = document.getElementById("saveStatus");
let pageFlip;
let editMode = false;
let dirty = false;
let activeDrag = null;

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}
function markDirty() {
  dirty = true;
  saveStatus.textContent = "Ada perubahan belum disimpan";
}
function getPages() { return [...bookElement.querySelectorAll(":scope > .page")]; }
function updateCounter() {
  if (!pageFlip) { pageCounter.textContent = `1 / ${getPages().length}`; return; }
  pageCounter.textContent = `${pageFlip.getCurrentPageIndex() + 1} / ${getPages().length}`;
}
function initFlip() {
  if (!window.St || !window.St.PageFlip) {
    notify("Library animasi buku gagal dimuat. Periksa koneksi internet atau CDN PageFlip.");
    bookElement.classList.add("flip-fallback");
    return;
  }
  if (pageFlip) {
    const current = Math.min(pageFlip.getCurrentPageIndex(), getPages().length - 1);
    pageFlip.destroy();
    pageFlip = null;
    pageFlip = new St.PageFlip(bookElement, {
      width: 420, height: 560, size: "stretch", minWidth: 280, maxWidth: 520,
      minHeight: 380, maxHeight: 700, showCover: true, mobileScrollSupport: false,
      drawShadow: true, maxShadowOpacity: .22, flippingTime: 750, usePortrait: true,
      startPage: Math.max(0, current), autoSize: true, clickEventForward: true
    });
  } else {
    pageFlip = new St.PageFlip(bookElement, {
      width: 420, height: 560, size: "stretch", minWidth: 280, maxWidth: 520,
      minHeight: 380, maxHeight: 700, showCover: true, mobileScrollSupport: false,
      drawShadow: true, maxShadowOpacity: .22, flippingTime: 750, usePortrait: true,
      autoSize: true, clickEventForward: true
    });
  }
  pageFlip.loadFromHTML(getPages());
  pageFlip.on("flip", updateCounter);
  updateCounter();
}
function getCurrentPage() {
  const index = pageFlip ? pageFlip.getCurrentPageIndex() : 0;
  return getPages()[index] || getPages()[0];
}
function setEditMode(value) {
  editMode = value;
  document.body.classList.toggle("edit-mode", editMode);
  document.getElementById("editToggle").classList.toggle("active", editMode);
  document.getElementById("editToggle").textContent = editMode ? "✓ Selesai edit" : "✎ Mode edit";
  notify(editMode ? "Mode edit aktif — tarik elemen untuk memindahkan." : "Mode baca aktif.");
}
document.getElementById("editToggle").addEventListener("click", () => setEditMode(!editMode));

function makeText() {
  const el = document.createElement("div");
  el.className = "editable-item text-item";
  el.style.cssText = "left:12%;top:20%;width:76%";
  el.innerHTML = "<h2>Klik untuk judul</h2><p>Klik teks ini untuk mengganti isi cerita. Kamu juga bisa menarik kotak ini ke posisi lain.</p>";
  return el;
}
function makeImage() {
  const url = prompt("Masukkan URL gambar (https://...):");
  if (!url) return null;
  const el = document.createElement("div");
  el.className = "editable-item image-item";
  el.style.cssText = "left:15%;top:25%;width:70%";
  const img = document.createElement("img");
  img.src = url; img.alt = "Ilustrasi cerita";
  img.onerror = () => notify("Gambar tidak dapat dimuat. Periksa URL-nya.");
  const caption = document.createElement("small");
  caption.textContent = "Klik dua kali untuk mengubah keterangan.";
  el.append(img, caption);
  return el;
}
function makeVideo() {
  const url = prompt("Masukkan URL YouTube atau link embed video:");
  if (!url) return null;
  let embed = url;
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]+)/);
  if (yt) embed = `https://www.youtube.com/embed/${yt[1]}`;
  const el = document.createElement("div");
  el.className = "editable-item video-item";
  el.style.cssText = "left:12%;top:25%;width:76%";
  const frame = document.createElement("iframe");
  frame.src = embed; frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"; frame.allowFullscreen = true;
  el.append(frame);
  return el;
}
function addElement(element) {
  if (!element) return;
  getCurrentPage().querySelector(".paper").append(element);
  setEditMode(true);
  markDirty();
}
document.getElementById("addText").addEventListener("click", () => addElement(makeText()));
document.getElementById("addImage").addEventListener("click", () => addElement(makeImage()));
document.getElementById("addVideo").addEventListener("click", () => addElement(makeVideo()));
document.getElementById("addPage").addEventListener("click", () => {
  const number = getPages().length + 1;
  const page = document.createElement("div");
  page.className = "page";
  page.innerHTML = `<div class="paper"><div class="page-number">${String(number).padStart(2,"0")}</div><div class="editable-item text-item" style="left:12%;top:15%;width:76%"><h2>Bab baru</h2><p>Mulai tulis ceritamu di sini...</p></div></div>`;
  bookElement.append(page);
  initFlip();
  pageFlip.turnToPage(number - 1);
  setEditMode(true);
  markDirty();
  notify("Halaman baru ditambahkan.");
});

document.getElementById("prevButton").addEventListener("click", () => pageFlip ? pageFlip.flipPrev() : notify("Animasi buku belum tersedia."));
document.getElementById("nextButton").addEventListener("click", () => pageFlip ? pageFlip.flipNext() : notify("Animasi buku belum tersedia."));

document.addEventListener("click", event => {
  if (!editMode) return;
  const item = event.target.closest(".editable-item");
  if (!item) return;
  if (event.target.closest("iframe")) return;
  if (item.classList.contains("text-item") && !activeDrag) {
    event.preventDefault();
    item.contentEditable = "true";
    item.focus();
  }
});
document.addEventListener("focusout", event => {
  if (event.target.matches(".editable-item[contenteditable=true]")) {
    event.target.contentEditable = "false";
    markDirty();
  }
});
document.addEventListener("dblclick", event => {
  if (!editMode) return;
  const item = event.target.closest(".editable-item");
  if (!item) return;
  if (item.classList.contains("image-item") && event.target.tagName === "IMG") {
    const url = prompt("URL gambar baru:", event.target.src);
    if (url) { event.target.src = url; markDirty(); }
  } else if (item.classList.contains("image-item") && event.target.tagName === "SMALL") {
    const caption = prompt("Keterangan gambar:", event.target.textContent);
    if (caption !== null) { event.target.textContent = caption; markDirty(); }
  } else if (item.classList.contains("video-item")) {
    const frame = item.querySelector("iframe");
    const url = prompt("URL video baru:", frame ? frame.src : "");
    if (url) {
      const yt = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]+)/);
      if (frame) frame.src = yt ? `https://www.youtube.com/embed/${yt[1]}` : url;
      markDirty();
    }
  }
});

document.addEventListener("pointerdown", event => {
  if (!editMode) return;
  const item = event.target.closest(".editable-item");
  if (!item || event.target.closest("iframe") || event.target.isContentEditable) return;
  if (event.target.tagName === "IMG") return;
  activeDrag = {item, startX:event.clientX, startY:event.clientY,
    left:parseFloat(item.style.left)||0, top:parseFloat(item.style.top)||0,
    parent:item.parentElement.getBoundingClientRect()};
  item.setPointerCapture?.(event.pointerId);
});
document.addEventListener("pointermove", event => {
  if (!activeDrag) return;
  const a = activeDrag;
  const dx = (event.clientX - a.startX) / a.parent.width * 100;
  const dy = (event.clientY - a.startY) / a.parent.height * 100;
  a.item.style.left = `${Math.max(0, Math.min(90, a.left + dx))}%`;
  a.item.style.top = `${Math.max(0, Math.min(92, a.top + dy))}%`;
});
document.addEventListener("pointerup", () => {
  if (activeDrag) markDirty();
  activeDrag = null;
});

function saveBook() {
  const data = {title:document.getElementById("bookTitle").textContent, pages:getPages().map(p=>p.outerHTML)};
  localStorage.setItem("novelNotebookData", JSON.stringify(data));
  dirty = false;
  saveStatus.textContent = "Tersimpan";
  notify("Cerita tersimpan di browser ini.");
}
document.getElementById("saveButton").addEventListener("click", saveBook);
function loadBook() {
  try {
    const raw = localStorage.getItem("novelNotebookData");
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.title) document.getElementById("bookTitle").textContent = data.title;
    if (Array.isArray(data.pages) && data.pages.length) {
      bookElement.innerHTML = data.pages.join("");
    }
  } catch(e) { console.warn("Tidak dapat membaca simpanan lokal", e); }
}
document.getElementById("renameButton").addEventListener("click", () => {
  const title = prompt("Judul buku:", document.getElementById("bookTitle").textContent);
  if (title && title.trim()) {
    document.getElementById("bookTitle").textContent = title.trim();
    markDirty();
  }
});
document.getElementById("exportButton").addEventListener("click", () => {
  const clone = document.documentElement.cloneNode(true);
  clone.querySelectorAll(".page").forEach((p,i) => {
    const original = getPages()[i];
    if (original) p.innerHTML = original.innerHTML;
  });
  clone.querySelector("#bookTitle").textContent = document.getElementById("bookTitle").textContent;
  const blob = new Blob(["<!doctype html>\n" + clone.outerHTML], {type:"text/html;charset=utf-8"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "novelku.html";
  link.click();
  URL.revokeObjectURL(link.href);
  notify("File HTML cerita berhasil dibuat.");
});

loadBook();
initFlip();
window.addEventListener("beforeunload", event => {
  if (dirty) { event.preventDefault(); event.returnValue = ""; }
});
