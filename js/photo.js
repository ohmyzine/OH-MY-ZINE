(() => {
  "use strict";

  if (window.OHMYZINE_OS_STAGE_HOST) return;

  const MANIFEST_URL = "data/photos.json";
  const SELECTION_KEY = "oh-my-zine:selected-photo";

  const cabinet = document.querySelector(".photo-vault");
  const grid = document.querySelector("#photo-grid");
  const empty = document.querySelector("#photo-empty");
  const total = document.querySelector("#photo-total");
  const message = document.querySelector("#photo-library-message");
  const loadedCount = document.querySelector("#photo-loaded-count");

  const viewer = document.querySelector("#photo-viewer");
  const viewerImage = document.querySelector("#photo-viewer-image");
  const viewerName = document.querySelector("#photo-viewer-name");
  const viewerCount = document.querySelector("#photo-viewer-count");
  const viewerClose = document.querySelector("#photo-viewer-close");
  const viewerPrev = document.querySelector("#photo-viewer-prev");
  const viewerNext = document.querySelector("#photo-viewer-next");

  let photos = [];
  let viewerIndex = 0;

  function rememberPhoto(src) {
    try {
      sessionStorage.setItem(SELECTION_KEY, src);
    } catch {
      // The photo link also carries the selection when storage is blocked.
    }
  }

  function savedPhotoIndex() {
    try {
      const src = sessionStorage.getItem(SELECTION_KEY);
      return photos.findIndex(photo => photo.src === src);
    } catch {
      return -1;
    }
  }

  function setupCabinet(loadFailed = false) {
    const image = cabinet.querySelector("#photo-vault-image");
    const link = cabinet.querySelector(".photo-preview-link");
    const count = cabinet.querySelector("#photo-count");
    const previous = cabinet.querySelector("#photo-previous");
    const next = cabinet.querySelector("#photo-next");
    const status = cabinet.querySelector("#photo-vault-message");

    if (!photos.length) {
      count.textContent = loadFailed ? "—" : "0 / 0";
      status.textContent = loadFailed ? "写真を読み込めませんでした" : "写真はまだありません";
      return;
    }

    let current = Math.max(0, savedPhotoIndex());
    function showPhoto(index) {
      current = (index + photos.length) % photos.length;
      const photo = photos[current];
      image.src = photo.src;
      image.alt = photo.alt;
      link.href = "photo.html?" + new URLSearchParams({ photo: photo.src });
      count.textContent = `${current + 1} / ${photos.length}`;
      rememberPhoto(photo.src);
    }

    previous.disabled = photos.length < 2;
    next.disabled = photos.length < 2;
    previous.addEventListener("click", () => showPhoto(current - 1));
    next.addEventListener("click", () => showPhoto(current + 1));
    image.addEventListener("error", () => {
      status.textContent = "写真を読み込めませんでした";
    });
    image.addEventListener("load", () => { status.textContent = ""; });
    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      const selected = savedPhotoIndex();
      if (selected >= 0) showPhoto(selected);
    });
    showPhoto(current);
  }

  function setMessage(text) {
    if (message) message.textContent = text;
  }

  function normalizePhotoEntry(entry, index) {
    if (typeof entry === "string" && entry) {
      return {
        src: `images/photos/${entry}`,
        name: entry,
        alt: entry,
      };
    }

    const file = entry?.file || "";
    const src = entry?.src || (file ? `images/photos/${file}` : "");

    return {
      src,
      name: entry?.title || entry?.name || file || `PHOTO_${String(index + 1).padStart(3, "0")}`,
      alt: entry?.alt || entry?.title || entry?.name || file || `PHOTO ${index + 1}`,
      caption: entry?.caption || "",
      date: entry?.date || "",
    };
  }

  function renderGrid() {
    grid.querySelectorAll(".photo-tile").forEach((tile) => tile.remove());

    total.textContent = String(photos.length).padStart(3, "0");
    loadedCount.textContent = `${String(photos.length).padStart(3, "0")} PHOTOS`;
    empty.hidden = photos.length > 0;

    photos.forEach((photo, index) => {
      const tile = document.createElement("article");
      tile.className = "photo-tile";

      const open = document.createElement("button");
      open.type = "button";
      open.className = "photo-tile-open";
      open.setAttribute("aria-label", `${photo.name}を開く`);

      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.alt;
      img.loading = index < 8 ? "eager" : "lazy";
      img.decoding = "async";

      const meta = document.createElement("span");
      meta.className = "photo-tile-name";
      meta.textContent = photo.name;

      open.append(img);
      tile.append(open, meta);
      grid.append(tile);

      open.addEventListener("click", () => openViewer(index));
    });
  }

  async function loadPhotos() {
    setMessage("LOADING PHOTO ARCHIVE...");

    try {
      const response = await fetch(MANIFEST_URL, { cache: "no-store" });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const entries = Array.isArray(data) ? data : data?.photos;
      if (Array.isArray(entries)) {
        photos = entries.map(normalizePhotoEntry).filter((photo) => photo.src);
      }
    } catch (error) {
      console.info("PHOTO manifest load failed", error);
      if (cabinet) return setupCabinet(true);
      renderGrid();
      setMessage("PHOTO ARCHIVE LOAD ERROR");
      return;
    }

    if (cabinet) return setupCabinet();
    renderGrid();
    setMessage(photos.length ? "PUBLIC ARCHIVE / READY" : "PUBLIC ARCHIVE / EMPTY");
    const requested = new URLSearchParams(location.search).get("photo");
    const selected = photos.findIndex(photo => photo.src === requested);
    if (selected >= 0) openViewer(selected);
  }

  function openViewer(index) {
    if (!photos.length) return;

    viewerIndex = Math.max(0, Math.min(index, photos.length - 1));
    renderViewer();

    if (typeof viewer.showModal === "function") viewer.showModal();
    else viewer.setAttribute("open", "");
  }

  function renderViewer() {
    const photo = photos[viewerIndex];
    if (!photo) return;

    viewerImage.src = photo.src;
    viewerImage.alt = photo.alt;
    rememberPhoto(photo.src);
    viewerName.textContent = photo.name;
    viewerCount.textContent = `${viewerIndex + 1} / ${photos.length}`;
  }

  function closeViewer() {
    if (viewer.open && typeof viewer.close === "function") viewer.close();
    else viewer.removeAttribute("open");
  }

  viewerClose?.addEventListener("click", closeViewer);
  viewer?.addEventListener("close", () => {
    const page = window.frameElement?.id === "ohmy-os-stage-frame" ? window.parent : window;
    const url = new URL(page.location.href);
    if (!url.searchParams.has("photo")) return;
    url.searchParams.delete("photo");
    page.history.replaceState(page.history.state, "", url);
  });

  viewerPrev?.addEventListener("click", () => {
    if (!photos.length) return;
    viewerIndex = (viewerIndex - 1 + photos.length) % photos.length;
    renderViewer();
  });

  viewerNext?.addEventListener("click", () => {
    if (!photos.length) return;
    viewerIndex = (viewerIndex + 1) % photos.length;
    renderViewer();
  });

  viewer?.addEventListener("click", (event) => {
    if (event.target === viewer) closeViewer();
  });

  window.addEventListener("keydown", (event) => {
    if (!viewer?.open) return;
    if (event.key === "ArrowLeft") viewerPrev?.click();
    if (event.key === "ArrowRight") viewerNext?.click();
    if (event.key === "Escape") closeViewer();
  });

  loadPhotos();
})();
