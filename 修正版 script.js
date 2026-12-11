"use strict";

const imageWidth = 673;
const imageHeight = 819;
const imagePath = "./campus-map.png";
const imageBounds = [[0, 0], [imageHeight, imageWidth]];

const mapElement = document.getElementById("map");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const resultContent = document.getElementById("resultContent");
const resetMapButton = document.getElementById("resetMapButton");
const quickSearchButtons = document.querySelectorAll(".quick-search");

if (!mapElement) throw new Error('index.htmlにid="map"がありません。');
if (typeof L === "undefined") {
  mapElement.innerHTML = "<p>Leafletを読み込めませんでした。</p>";
  throw new Error("Leafletが読み込まれていません。");
}

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -2,
  maxZoom: 3,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  attributionControl: false
});

const campusImage = L.imageOverlay(imagePath, imageBounds, {
  alt: "新潟薬科大学 新津キャンパス案内図",
  interactive: false,
  opacity: 1
}).addTo(map);

map.fitBounds(imageBounds, { padding: [10, 10] });
map.setMaxBounds([[-200, -200], [imageHeight + 200, imageWidth + 200]]);

let roomData = [];
let searchMarker = null;

const searchMarkerIcon = L.divIcon({
  className: "",
  html: '<div class="search-marker" aria-hidden="true"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -16]
});

campusImage.on("error", () => {
  showError("校内図を読み込めませんでした。campus-map.pngの名前と保存場所を確認してください。");
});

async function loadRoomData() {
  try {
    const response = await fetch("./rooms.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("rooms.jsonは配列ではありません。");
    roomData = data.filter(place =>
      place && typeof place.name === "string" &&
      Number.isFinite(Number(place.x)) && Number.isFinite(Number(place.y))
    );
    if (roomData.length === 0) showError("利用できる場所データがありません。");
  } catch (error) {
    console.error(error);
    showError("教室データを読み込めませんでした。rooms.jsonを確認してください。");
  }
}

function normalizeKeyword(value) {
  return String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, "").replace(/-/g, "").toUpperCase();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function searchableWords(place) {
  const words = [place.name, place.building, place.floor, place.category, place.description];
  if (Array.isArray(place.aliases)) words.push(...place.aliases);
  return words.filter(word => typeof word === "string" && word.trim());
}

function searchPlace(keyword) {
  const original = String(keyword ?? "").trim();
  const normalized = normalizeKeyword(original);
  if (!normalized) return showError("教室番号または施設名を入力してください。");
  if (!roomData.length) return showError("教室データを読み込み中、または読み込みに失敗しています。");

  const exact = roomData.find(place => searchableWords(place).some(word => normalizeKeyword(word) === normalized));
  if (exact) return displayPlace(exact);

  const partial = roomData.filter(place => searchableWords(place).some(word => normalizeKeyword(word).includes(normalized)));
  if (partial.length === 1) return displayPlace(partial[0]);
  if (partial.length > 1) return displayMultipleResults(partial, original);

  removeSearchMarker();
  showError(`「${original}」は登録されていません。`);
}

function displayPlace(place) {
  const x = Number(place.x);
  const y = Number(place.y);
  const position = [imageHeight - y, x];
  removeSearchMarker();
  searchMarker = L.marker(position, { icon: searchMarkerIcon, title: place.name }).addTo(map);
  searchMarker.bindPopup(`<strong>${escapeHtml(place.name)}</strong><br>建物：${escapeHtml(place.building || "情報なし")}<br>階：${escapeHtml(place.floor || "情報なし")}`).openPopup();
  map.flyTo(position, 1.25, { animate: true, duration: 0.7 });
  resultContent.innerHTML = `<h3>${escapeHtml(place.name)}</h3><dl class="room-detail"><dt>建物</dt><dd>${escapeHtml(place.building || "情報なし")}</dd><dt>階</dt><dd>${escapeHtml(place.floor || "情報なし")}</dd><dt>種類</dt><dd>${escapeHtml(place.category || "施設")}</dd><dt>案内</dt><dd>${escapeHtml(place.description || "説明は未登録です。")}</dd></dl>`;
}

function displayMultipleResults(results, original) {
  removeSearchMarker();
  const limited = results.slice(0, 10);
  resultContent.innerHTML = `<h3>「${escapeHtml(original)}」の検索候補</h3><div class="result-list">${limited.map((place, index) => `<button type="button" class="result-choice" data-result-index="${index}"><strong>${escapeHtml(place.name)}</strong><span>${escapeHtml(place.building || "")} ${escapeHtml(place.floor || "")}</span></button>`).join("")}</div>`;
  resultContent.querySelectorAll(".result-choice").forEach(button => {
    button.addEventListener("click", () => displayPlace(limited[Number(button.dataset.resultIndex)]));
  });
}

function showError(message) {
  if (resultContent) resultContent.innerHTML = `<div class="search-error" role="alert">${escapeHtml(message)}</div>`;
}

function removeSearchMarker() {
  if (searchMarker) {
    map.removeLayer(searchMarker);
    searchMarker = null;
  }
}

searchForm?.addEventListener("submit", event => {
  event.preventDefault();
  searchPlace(searchInput?.value || "");
});

quickSearchButtons.forEach(button => {
  button.addEventListener("click", () => {
    const keyword = button.dataset.keyword || "";
    if (searchInput) searchInput.value = keyword;
    searchPlace(keyword);
  });
});

resetMapButton?.addEventListener("click", () => {
  removeSearchMarker();
  map.closePopup();
  map.fitBounds(imageBounds, { padding: [10, 10] });
  resultContent.innerHTML = '<p>教室番号または施設名を入力して検索してください。</p><p class="example-text">検索例：B101、B303、食堂、体育館</p>';
  if (searchInput) searchInput.value = "";
});

window.addEventListener("resize", () => map.invalidateSize());
window.addEventListener("load", () => setTimeout(() => map.invalidateSize(), 200));

loadRoomData();
