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
      const date = new Date(release.published_at).toLocaleDateString("ja-JP");
      const asset = release.assets.find(a => a.name === INSTALLER_NAME);
      const size = asset ? `・${Math.round(asset.size / 1024 / 1024)}MB` : "";
      releaseMeta.textContent = `${release.tag_name}（${date}）${size}`;   // 対応 OS は HTML 側で次の行に書いてある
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
