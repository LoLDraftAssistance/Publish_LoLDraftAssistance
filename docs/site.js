// 配布元（GitHub Releases）。ファイル名にバージョンを入れないことで、リンクを固定できる
const REPOSITORY = "loldraftassistance/Publish_LoLDraftAssistance";
const INSTALLER_NAME = "LoLDraftAssistance-Setup.exe";
const ZIP_NAME = "LoLDraftAssistance-win-x64.zip";
const latestDownloadUrl = fileName => `https://github.com/${REPOSITORY}/releases/latest/download/${fileName}`;

// class="download" のリンクはインストーラー、class="download-zip" のリンクは zip の最新版にする
document.querySelectorAll("a.download").forEach(link => {
  link.href = latestDownloadUrl(INSTALLER_NAME);
});
document.querySelectorAll("a.download-zip").forEach(link => {
  link.href = latestDownloadUrl(ZIP_NAME);
});

// 最新版のバージョンと日付を表示する（取れなくてもダウンロードはできる）
const releaseMeta = document.getElementById("release-meta");
if (releaseMeta) {
  fetch(`https://api.github.com/repos/${REPOSITORY}/releases/latest`)
    .then(response => response.ok ? response.json() : Promise.reject(response.status))
    .then(release => {
      const asset = release.assets.find(a => a.name === INSTALLER_NAME);
      const size = asset ? ` · ${Math.round(asset.size / 1024 / 1024)}MB` : "";
      releaseMeta.textContent = `${release.tag_name}${size}`;   // 対応 OS は HTML 側で次の行に書いてある
    })
    .catch(() => {});
}

// class="zoomable" の画像をクリックすると、拡大表示する（Esc か背景のクリックで閉じる）
const zoomableImageList = document.querySelectorAll("img.zoomable");
if (zoomableImageList.length > 0) {
  const lightbox = document.createElement("dialog");
  lightbox.className = "lightbox";
  const lightboxImage = document.createElement("img");
  lightbox.appendChild(lightboxImage);
  document.body.appendChild(lightbox);
  lightbox.addEventListener("click", () => lightbox.close());

  zoomableImageList.forEach(image => {
    image.addEventListener("click", () => {
      lightboxImage.src = image.src;
      lightboxImage.alt = image.alt;
      lightbox.showModal();
    });
  });
}

// ブラウザーの言語のページがあれば、上に案内を出す（勝手には移動しない）。言語を選んだか、案内を閉じたら、もう出さない
const LANGUAGE_CHOSEN_KEY = "isLanguageChosen";
const readIsLanguageChosen = () => {
  try { return localStorage.getItem(LANGUAGE_CHOSEN_KEY) !== null; } catch { return false; }   // 保存が禁止されている環境
};
const saveIsLanguageChosen = () => {
  try { localStorage.setItem(LANGUAGE_CHOSEN_KEY, "1"); } catch { /* 覚えられないだけ */ }
};
const languageSuggestionList = [...document.querySelectorAll(".language-suggestion")];
const pageLanguage = document.documentElement.lang;
const supportedLanguageList = [pageLanguage, ...languageSuggestionList.map(suggestion => suggestion.lang)];
const preferredLanguage = navigator.languages
  .map(language => language.split("-")[0])
  .find(language => supportedLanguageList.includes(language)) ?? (supportedLanguageList.includes("en") ? "en" : pageLanguage);
if (!readIsLanguageChosen()) {
  const suggestion = languageSuggestionList.find(element => element.lang === preferredLanguage);
  if (suggestion) {
    suggestion.hidden = false;
    suggestion.querySelector("button").addEventListener("click", () => {
      saveIsLanguageChosen();
      suggestion.hidden = true;
    });
  }
}
document.querySelectorAll(".language-menu a, .language-suggestion a").forEach(link => {
  link.addEventListener("click", saveIsLanguageChosen);
});

// 言語のメニューは、外を押すか Esc で閉じる
const languageMenu = document.querySelector(".language-menu");
if (languageMenu) {
  document.addEventListener("click", event => {
    if (!languageMenu.contains(event.target)) languageMenu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") languageMenu.open = false;
  });
}

// 仕組みのページ：図の棒に触れるか Tab で選ぶと、値を出す
const chartMarkList = document.querySelectorAll(".plot .mark");
if (chartMarkList.length > 0) {
  const chartTip = document.createElement("div");
  chartTip.className = "chart-tip";
  chartTip.hidden = true;
  document.body.appendChild(chartTip);

  const showChartTip = (mark, x, y) => {
    chartTip.textContent = mark.dataset.tip;
    chartTip.hidden = false;
    const { width, height } = chartTip.getBoundingClientRect();
    const isOverBottom = y + 18 + height > innerHeight;
    chartTip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - width - 8))}px`;
    chartTip.style.top = `${isOverBottom ? y - height - 10 : y + 18}px`;
  };
  const hideChartTip = () => { chartTip.hidden = true; };

  chartMarkList.forEach(mark => {
    mark.addEventListener("pointermove", event => showChartTip(mark, event.clientX, event.clientY));
    mark.addEventListener("pointerleave", hideChartTip);
    mark.addEventListener("focus", () => {
      const { left, width, bottom } = mark.getBoundingClientRect();
      showChartTip(mark, left + width / 2, bottom - 10);
    });
    mark.addEventListener("blur", hideChartTip);
  });
}

// 仕組みのページ：目次で、いま読んでいる章に印を付ける
const contentsLinkList = [...document.querySelectorAll(".contents a")];
if (contentsLinkList.length > 0) {
  const sectionList = contentsLinkList.map(link => document.querySelector(link.hash));
  const markCurrentSection = () => {
    const startedSectionCount = sectionList.filter(section => section.getBoundingClientRect().top < 160).length;
    const currentIndex = Math.max(startedSectionCount - 1, 0);
    contentsLinkList.forEach((link, index) => {
      if (index === currentIndex) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", markCurrentSection, { passive: true });
  markCurrentSection();
}
