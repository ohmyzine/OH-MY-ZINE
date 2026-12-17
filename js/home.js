(() => {
  "use strict";

  if (window.OHMYZINE_OS_STAGE_HOST) return;

  const recommendationGrid = document.querySelector("#recommendation-grid");
  const shuffleButton = document.querySelector("#recommendation-shuffle");
  const magazineWindow = document.querySelector(".magazine-window");
  const controlsRoot = document.querySelector(".desktop-site-titlebar");
  const minimizeButton = controlsRoot?.querySelector('[data-window-action="minimize"], #window-minimize');
  const maximizeButton = controlsRoot?.querySelector('[data-window-action="maximize"], #window-maximize');
  const closeButton = controlsRoot?.querySelector('[data-window-action="close"], #window-close');
  const reopenButton = document.querySelector("#window-reopen");
  const closedScreen = document.querySelector("#closed-screen");
  const systemBar = document.querySelector(".system-bar");
  const softCursor = document.querySelector("#soft-cursor");

  const fallbackArticles = [
    {
      title: "NewJeans『Attention』のファッションを読み解く",
      url: "article.html",
      category: "FASHION / MUSIC / Y2K",
      image: "images/attention-main.jpg",
      description:
        "スポーツウェア、HIPHOP、R&B。その背景にあるカルチャーを辿ります。",
    },
  ];

  let articles = fallbackArticles;

  function setWindowMinimized(isMinimized) {
    if (!magazineWindow || !minimizeButton || !maximizeButton) {
      return;
    }

    magazineWindow.classList.toggle("is-minimized", isMinimized);
    minimizeButton.setAttribute("aria-pressed", String(isMinimized));

    if (isMinimized) {
      magazineWindow.classList.remove("is-maximized");
      document.body.classList.remove("window-maximized");
      maximizeButton.setAttribute("aria-pressed", "false");
      window.OhMyZineSharedUI?.setSearchOpen?.(false);
    }
  }

  function setWindowMaximized(isMaximized) {
    if (!magazineWindow || !minimizeButton || !maximizeButton) {
      return;
    }

    magazineWindow.classList.toggle("is-maximized", isMaximized);
    document.body.classList.toggle("window-maximized", isMaximized);
    maximizeButton.setAttribute("aria-pressed", String(isMaximized));

    if (isMaximized) {
      magazineWindow.classList.remove("is-minimized");
      minimizeButton.setAttribute("aria-pressed", "false");
    }
  }

  function closeMagazineWindow() {
    if (!magazineWindow || !closedScreen) {
      return;
    }

    window.OhMyZineSharedUI?.setSearchOpen?.(false);
    setWindowMinimized(false);
    setWindowMaximized(false);
    magazineWindow.hidden = true;
    closedScreen.hidden = false;
    reopenButton?.focus();
  }

  function reopenMagazineWindow() {
    if (!magazineWindow || !closedScreen) {
      return;
    }

    closedScreen.hidden = true;
    magazineWindow.hidden = false;
    minimizeButton?.focus();
  }

  function shuffled(items) {
    const result = [...items];

    for (let index = result.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
    }

    return result;
  }

  function createArticleCard(article) {
    const link = document.createElement("a");
    link.className = "recommendation-card";
    link.href = article.url;

    const image = document.createElement("img");
    image.src = article.image;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";

    const copy = document.createElement("span");
    copy.className = "recommendation-copy";

    const category = document.createElement("small");
    category.textContent = article.category;

    const title = document.createElement("strong");
    title.textContent = article.title;

    const description = document.createElement("span");
    description.textContent = article.description;

    copy.append(category, title, description);
    link.append(image, copy);

    return link;
  }

  function createSoonCard() {
    const card = document.createElement("div");
    card.className = "recommendation-card recommendation-soon";

    const number = document.createElement("b");
    number.textContent = "02";

    const copy = document.createElement("span");
    copy.className = "recommendation-copy";

    const label = document.createElement("small");
    label.textContent = "NEXT PICK";

    const title = document.createElement("strong");
    title.textContent = "NEW ARTICLE SOON";

    const description = document.createElement("span");
    description.textContent = "記事が増えると、ここにもランダムで表示されます。";

    copy.append(label, title, description);
    card.append(number, copy);

    return card;
  }

  function renderRecommendations(shuffle = false) {
    if (!recommendationGrid) {
      return;
    }

    recommendationGrid.replaceChildren();

    const featured = ["article.html", "article-ipod.html"]
      .map(url => articles.find(article => article.url === url))
      .filter(Boolean);
    const selected = shuffle
      ? shuffled(articles).slice(0, 2)
      : [...featured, ...articles.filter(article => !featured.includes(article))].slice(0, 2);
    selected.forEach((article) => {
      recommendationGrid.append(createArticleCard(article));
    });

    while (recommendationGrid.children.length < 2) {
      recommendationGrid.append(createSoonCard());
    }
  }

  async function loadArticles() {
    try {
      const loadedArticles = window.OhMyZineSharedUI?.getArticles
        ? await window.OhMyZineSharedUI.getArticles()
        : await fetch("data/articles.json", { cache: "no-store" }).then((response) => {
            if (!response.ok) throw new Error("記事一覧を読み込めませんでした");
            return response.json();
          });

      if (Array.isArray(loadedArticles) && loadedArticles.length > 0) {
        articles = loadedArticles;
      }
    } catch (error) {
      console.info("既定の記事一覧を表示します", error);
    }

    renderRecommendations();
  }

  shuffleButton?.addEventListener("click", () => {
    renderRecommendations(true);
    shuffleButton.closest("details").open = false;
    recommendationGrid?.scrollIntoView({ block: "nearest" });
  });
  minimizeButton?.addEventListener("click", () => {
    setWindowMinimized(!magazineWindow?.classList.contains("is-minimized"));
  });
  maximizeButton?.addEventListener("click", () => {
    const willMaximize = !magazineWindow?.classList.contains("is-maximized");

    if (willMaximize) {
      window.OhMyZineSharedUI?.resetWindowPosition?.();
    }

    setWindowMaximized(willMaximize);
  });
  closeButton?.addEventListener("click", closeMagazineWindow);
  reopenButton?.addEventListener("click", reopenMagazineWindow);
  loadArticles();
})();

(() => {
  "use strict";

  const widget = document.querySelector("#magazine-collection-widget");
  const infoButton = document.querySelector("#magazine-info-button");
  const infoPanel = document.querySelector("#magazine-info-panel");
  const closeButton = document.querySelector("#magazine-close-button");

  if (!widget || !closeButton) {
    return;
  }

  const setExpanded = (button, panel, expanded) => {
    if (!button || !panel) {
      return;
    }

    button.setAttribute("aria-expanded", String(expanded));
    panel.hidden = !expanded;
  };

  infoButton?.addEventListener("click", () => {
    const expanded = infoButton.getAttribute("aria-expanded") !== "true";
    setExpanded(infoButton, infoPanel, expanded);
  });


  closeButton.addEventListener("click", () => {
    widget.hidden = true;
  });
})();

/* =========================
   FREE DESKTOP PET / PARODY INSTALLER
   A harmless in-page gimmick. No file is actually downloaded or installed.
========================= */
(() => {
  "use strict";

  const ad = document.querySelector("#desktop-pet-ad");
  if (!ad) return;

  const PET_POSITION_KEY = "oh-my-zine-desktop-pet-position-v1";
  let installer = null;
  let pet = null;
  let bubbleTimer = null;
  let sleepTimer = null;
  let reactionIndex = 0;

  const reactions = ["わん！", "なにこれ？", "まて〜！", "♡", "OH!", "ZINE?" ];

  const canStore = () => {
    try {
      localStorage.setItem("__omz_test__", "1");
      localStorage.removeItem("__omz_test__");
      return true;
    } catch (error) {
      return false;
    }
  };

  const storageAvailable = canStore();

  const clearTimers = () => {
    window.clearTimeout(bubbleTimer);
    window.clearTimeout(sleepTimer);
  };

  const scheduleSleep = () => {
    window.clearTimeout(sleepTimer);
    sleepTimer = window.setTimeout(() => {
      if (!pet || pet.classList.contains("is-dragging")) return;
      pet.classList.add("is-sleeping");
      showBubble("Zzz…", 3200);
    }, 9000);
  };

  const showBubble = (message, duration = 1800) => {
    if (!pet) return;
    const bubble = pet.querySelector(".desktop-pet-bubble");
    if (!bubble) return;
    bubble.textContent = message;
    bubble.hidden = false;
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      bubble.hidden = true;
    }, duration);
  };

  const wakePet = () => {
    if (!pet) return;
    pet.classList.remove("is-sleeping");
    scheduleSleep();
  };

  const react = () => {
    if (!pet) return;
    wakePet();
    pet.classList.remove("is-reacting");
    // Restart the animation even on repeated clicks.
    void pet.offsetWidth;
    pet.classList.add("is-reacting");
    showBubble(reactions[reactionIndex % reactions.length]);
    reactionIndex += 1;
  };

  const savePetPosition = () => {
    if (!pet || !storageAvailable) return;
    const rect = pet.getBoundingClientRect();
    localStorage.setItem(PET_POSITION_KEY, JSON.stringify({
      left: Math.round(rect.left),
      top: Math.round(rect.top),
    }));
  };

  const restorePetPosition = () => {
    if (!pet || !storageAvailable) return false;
    try {
      const saved = JSON.parse(localStorage.getItem(PET_POSITION_KEY) || "null");
      if (!saved || !Number.isFinite(saved.left) || !Number.isFinite(saved.top)) return false;
      const maxLeft = Math.max(8, window.innerWidth - 150);
      const maxTop = Math.max(8, window.innerHeight - 160);
      pet.style.left = `${Math.min(maxLeft, Math.max(8, saved.left))}px`;
      pet.style.top = `${Math.min(maxTop, Math.max(8, saved.top))}px`;
      pet.style.right = "auto";
      pet.style.bottom = "auto";
      return true;
    } catch (error) {
      return false;
    }
  };

  const checkKeychainEncounter = () => {
    if (!pet) return;
    const keychain = document.querySelector(".hanging-keychain");
    if (!keychain) return;
    const a = pet.getBoundingClientRect();
    const b = keychain.getBoundingClientRect();
    const overlap = !(a.right < b.left - 45 || a.left > b.right + 45 || a.bottom < b.top - 45 || a.top > b.bottom + 45);
    if (overlap) {
      showBubble("!?", 2500);
      pet.classList.add("is-surprised");
      window.setTimeout(() => pet?.classList.remove("is-surprised"), 750);
    }
  };

  const enableDrag = (node) => {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    let moved = false;

    node.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || event.target.closest(".desktop-pet-close")) return;
      const rect = node.getBoundingClientRect();
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      originLeft = rect.left;
      originTop = rect.top;
      moved = false;
      node.classList.add("is-dragging");
      node.style.left = `${rect.left}px`;
      node.style.top = `${rect.top}px`;
      node.style.right = "auto";
      node.style.bottom = "auto";
      node.setPointerCapture?.(pointerId);
      wakePet();
      event.preventDefault();
    });

    node.addEventListener("pointermove", (event) => {
      if (pointerId !== event.pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      const maxLeft = Math.max(4, window.innerWidth - node.offsetWidth - 4);
      const maxTop = Math.max(4, window.innerHeight - node.offsetHeight - 4);
      node.style.left = `${Math.min(maxLeft, Math.max(4, originLeft + dx))}px`;
      node.style.top = `${Math.min(maxTop, Math.max(4, originTop + dy))}px`;
    });

    const finishDrag = (event) => {
      if (pointerId !== event.pointerId) return;
      node.releasePointerCapture?.(pointerId);
      pointerId = null;
      node.classList.remove("is-dragging");
      if (moved) {
        savePetPosition();
        checkKeychainEncounter();
      } else {
        react();
      }
      scheduleSleep();
    };

    node.addEventListener("pointerup", finishDrag);
    node.addEventListener("pointercancel", finishDrag);
  };

  const spawnPet = ({ announce = true } = {}) => {
    if (pet) {
      pet.hidden = false;
      wakePet();
      if (announce) showBubble("ただいま！");
      return;
    }

    pet = document.createElement("div");
    pet.className = "desktop-pet is-entering";
    pet.setAttribute("role", "button");
    pet.setAttribute("tabindex", "0");
    pet.setAttribute("aria-label", "デスクトップペット。クリックするとリアクションします。ドラッグで移動できます。");
    pet.innerHTML = `
      <button class="desktop-pet-close" type="button" aria-label="デスクトップペットを閉じる">×</button>
      <span class="desktop-pet-bubble" hidden></span>
      <span class="desktop-pet-art" aria-hidden="true"></span>
      <small>OHMY_PET.EXE</small>
    `;
    document.body.appendChild(pet);

    const restored = restorePetPosition();
    if (!restored) {
      pet.style.right = "18px";
      pet.style.bottom = "18px";
    }

    enableDrag(pet);

    pet.querySelector(".desktop-pet-close")?.addEventListener("click", (event) => {
      event.stopPropagation();
      pet.hidden = true;
      clearTimers();
    });

    pet.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        react();
      }
    });

    window.setTimeout(() => pet?.classList.remove("is-entering"), 950);
    if (announce) window.setTimeout(() => showBubble("わん！"), 620);
    scheduleSleep();
  };

  const closeInstaller = () => {
    installer?.remove();
    installer = null;
  };

  const showCompleteDialog = () => {
    if (!installer) return;
    installer.classList.add("is-complete");
    const body = installer.querySelector(".pet-installer-body");
    if (!body) return;
    body.innerHTML = `
      <div class="pet-installer-complete-icon">✓</div>
      <div class="pet-installer-copy">
        <strong>Installation Complete!</strong>
        <span>Click [OK] to start.</span>
      </div>
      <button class="pet-installer-ok" type="button">OK</button>
    `;
    body.querySelector(".pet-installer-ok")?.addEventListener("click", () => {
      closeInstaller();
      spawnPet();
    });
    body.querySelector(".pet-installer-ok")?.focus();
  };

  const startProgress = () => {
    if (!installer) return;
    const bar = installer.querySelector(".pet-installer-progress > span");
    const percent = installer.querySelector(".pet-installer-percent");
    let value = 0;
    const tick = () => {
      if (!installer || !bar || !percent) return;
      value = Math.min(100, value + Math.ceil(Math.random() * 12));
      bar.style.width = `${value}%`;
      percent.textContent = `${value}%`;
      if (value < 100) {
        window.setTimeout(tick, 95 + Math.random() * 85);
      } else {
        window.setTimeout(showCompleteDialog, 360);
      }
    };
    window.setTimeout(tick, 220);
  };

  const openInstaller = () => {
    if (installer) return;
    if (pet && !pet.hidden) {
      react();
      return;
    }

    installer = document.createElement("div");
    installer.className = "pet-installer-layer";
    installer.innerHTML = `
      <section class="pet-installer-window" role="dialog" aria-modal="true" aria-labelledby="pet-installer-title">
        <header class="pet-installer-titlebar">
          <strong id="pet-installer-title">OHMY_PET.EXE</strong>
          <button class="pet-installer-x" type="button" aria-label="インストーラーを閉じる">×</button>
        </header>
        <div class="pet-installer-body">
          <span class="pet-installer-mini-dog" aria-hidden="true"></span>
          <div class="pet-installer-copy">
            <strong>Installing...</strong>
            <span>FREE DESKTOP PET / OH MY ZINE</span>
            <div class="pet-installer-progress" aria-label="インストール進捗"><span></span></div>
          </div>
          <b class="pet-installer-percent">0%</b>
        </div>
        <footer>※これはサイト内だけで動く演出です。実際のインストールは行いません。</footer>
      </section>
    `;
    document.body.appendChild(installer);

    installer.querySelector(".pet-installer-x")?.addEventListener("click", closeInstaller);
    installer.addEventListener("pointerdown", (event) => {
      if (event.target === installer) closeInstaller();
    });
    installer.querySelector(".pet-installer-x")?.focus();
    startProgress();
  };

  ad.addEventListener("click", (event) => {
    event.preventDefault();
    openInstaller();
  });

})();
