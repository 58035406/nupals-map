"use strict";

/* ==================================================
   新津キャンパスマップ
   Leaflet画像地図・教室検索
================================================== */


/* ==================================================
   画像の設定
================================================== */

/*
  campus-map.pngの表示サイズです。

  画像の実際のピクセル数と多少違っていても表示できますが、
  縦横比が大きく違うと画像やマーカーがずれることがあります。
*/
const imageWidth = 673;
const imageHeight = 819;

/*
  読み込む画像のファイル名です。

  GitHubにある画像名も必ず
  campus-map.png
  にしてください。
*/
const imagePath = "./campus-map.png";

/*
  Leaflet上で画像を表示する範囲です。
*/
const imageBounds = [
  [0, 0],
  [imageHeight, imageWidth]
];


/* ==================================================
   必要なHTML要素があるか確認
================================================== */

const mapElement = document.getElementById("map");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const resultContent = document.getElementById("resultContent");
const resetMapButton = document.getElementById("resetMapButton");
const quickSearchButtons = document.querySelectorAll(".quick-search");

if (!mapElement) {
  throw new Error(
    "index.htmlにid=\"map\"の要素がありません。"
  );
}

if (typeof L === "undefined") {
  mapElement.innerHTML =
    "<p>Leafletを読み込めませんでした。インターネット接続を確認してください。</p>";

  throw new Error(
    "Leafletが読み込まれていません。index.htmlのLeaflet設定を確認してください。"
  );
}


/* ==================================================
   Leafletの地図を作成
================================================== */

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -2,
  maxZoom: 3,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  attributionControl: false
});


/* ==================================================
   校内図を背景画像として表示
================================================== */

const campusImage = L.imageOverlay(
  imagePath,
  imageBounds,
  {
    alt: "新潟薬科大学 新津キャンパス案内図",
    interactive: false,
    opacity: 1
  }
);

campusImage.addTo(map);

/*
  初期表示では、画像全体が画面内に収まるようにします。
*/
map.fitBounds(imageBounds, {
  padding: [10, 10]
});

/*
  画像から離れすぎないよう、移動範囲を制限します。
*/
map.setMaxBounds([
  [-200, -200],
  [imageHeight + 200, imageWidth + 200]
]);


/* ==================================================
   画像読み込みエラーの確認
================================================== */

campusImage.on("error", () => {
  console.error(
    `画像を読み込めませんでした。画像パス：${imagePath}`
  );

  if (resultContent) {
    resultContent.innerHTML = `
      <div class="search-error" role="alert">
        <strong>校内図を読み込めませんでした。</strong>
        <p>
          GitHub上の画像名が
          <code>campus-map.png</code>
          になっているか確認してください。
        </p>
      </div>
    `;
  }
});


/* ==================================================
   教室データと検索マーカー
================================================== */

let roomData = [];
let searchMarker = null;


/* ==================================================
   赤い検索マーカーのデザイン
================================================== */

const searchMarkerIcon = L.divIcon({
  className: "",
  html: '<div class="search-marker" aria-hidden="true"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -16]
});


/* ==================================================
   rooms.jsonを読み込む
================================================== */

async function loadRoomData() {
  try {
    const response = await fetch("./rooms.json", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(
        `rooms.jsonの読み込みに失敗しました。HTTP ${response.status}`
      );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error(
        "rooms.jsonの一番外側は配列［ ］である必要があります。"
      );
    }

    /*
      必要な情報が入っているデータだけを使用します。
    */
    roomData = data.filter((place) => {
      return (
        place &&
        
