"use strict";

/* ==================================================
   新津キャンパスマップ
   Leaflet地図・教室検索
================================================== */

/*
  使用する画像 campus-map.png の大きさを指定します。

  今回の画像は、およそ
  横 673px × 縦 819px
  です。

  別の画像に差し替えた場合は、この数値も変更してください。
*/
const imageWidth = 673;
const imageHeight = 819;

/*
  Leafletの画像地図では、座標を [縦位置, 横位置] で指定します。
*/
const imageBounds = [
  [0, 0],
  [imageHeight, imageWidth]
];


/* ==================================================
   Leaflet地図を作成
================================================== */

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 3,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  attributionControl: false
});

/*
  campus-map.pngを地図の背景として表示します。
*/
L.imageOverlay(
  "./campus-map.png",
  imageBounds,
  {
    alt: "新潟薬科大学 新津キャンパス案内図",
    interactive: false
  }
).addTo(map);

/*
  最初は案内図全体を表示します。
*/
map.fitBounds(imageBounds);
map.setMaxBounds([
  [-150, -150],
  [imageHeight + 150, imageWidth + 150]
]);


/* ==================================================
   HTML要素を取得
================================================== */

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const resultContent = document.getElementById("resultContent");
const resetMapButton = document.getElementById("resetMapButton");
const quickSearchButtons = document.querySelectorAll(".quick-search");


/* ==================================================
   教室データ
================================================== */

/*
  rooms.jsonの読み込みが成功したら、
  この配列に教室・施設データが入ります。
*/
let roomData = [];

/*
  検索結果を示す赤いマーカーを保存します。
*/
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

async function loadRoomData() 
