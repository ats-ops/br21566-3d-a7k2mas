
/* =====================================================
   viewer.js
   骨格標本3Dビュアー

   機能
   ・標本切り替え
   ・部位選択
   ・部位ホットスポット
   ・3Dモデル上の座標取得
   ・座標マーカー表示
   ・カメラリセット
   ・背景色変更
   ・自動回転
===================================================== */

import { specimens } from "./config/index.js";

import {
    updateSpecimenInfo,
    createPartButtons,
    showDescription,
    showDefaultInfo,
    getPartData,
    clearActiveButton
} from "./ui.js";

import {
    createPin,
    clearPin,
    clearAllPins
} from "./hotspot.js";


/* =====================================================
   DOM取得
===================================================== */

const viewer = document.querySelector("#viewer");
const panel = document.querySelector("#panel");
const info = document.querySelector("#info");

// index.html のIDに合わせる
const modelSelect = document.querySelector("#modelSelect");

// 座標表示
const coordinateStatus =
    document.querySelector("#coordinate-status");

const coordinateX =
    document.querySelector("#coordinate-x");

const coordinateY =
    document.querySelector("#coordinate-y");

const coordinateZ =
    document.querySelector("#coordinate-z");

const clearCoordinateButton =
    document.querySelector("#clear-coordinate");

// 操作ボタン
const resetCameraButton =
    document.querySelector("#reset-camera");

const changeBackgroundButton =
    document.querySelector("#change-bg");

const toggleRotateButton =
    document.querySelector("#toggle-rotate");


/* =====================================================
   初期状態
===================================================== */

// 初期標本
let currentSpecimenID = "3593";
let currentSpecimen = specimens[currentSpecimenID];

// 選択中の部位
let currentPart = null;

// 座標マーカー
let tapMarker = null;

// 背景色
let backgroundIsBlack = true;

// 自動回転
let rotateEnabled = true;

// ポインター操作
let pointerStart = null;

// タップ判定距離
const TAP_THRESHOLD = 8;


/* =====================================================
   共通処理
===================================================== */

function setCoordinateStatus(message) {

    if (coordinateStatus) {
        coordinateStatus.textContent = message;
    }

}


/* =====================================================
   座標マーカー削除
===================================================== */

function clearTapMarker() {

    if (tapMarker) {
        tapMarker.remove();
        tapMarker = null;
    }

}


/* =====================================================
   座標表示リセット
===================================================== */

function resetCoordinates() {

    clearTapMarker();

    if (coordinateX) {
        coordinateX.textContent = "---";
    }

    if (coordinateY) {
        coordinateY.textContent = "---";
    }

    if (coordinateZ) {
        coordinateZ.textContent = "---";
    }

    setCoordinateStatus(
        "3Dモデルをタップしてください。"
    );

}


/* =====================================================
   座標表示
===================================================== */

function showTapCoordinates(position) {

    if (!position) return;

    if (coordinateX) {
        coordinateX.textContent =
            position.x.toFixed(5);
    }

    if (coordinateY) {
        coordinateY.textContent =
            position.y.toFixed(5);
    }

    if (coordinateZ) {
        coordinateZ.textContent =
            position.z.toFixed(5);
    }

    setCoordinateStatus(
        "モデル表面の座標を取得しました。"
    );

}


/* =====================================================
   座標マーカー作成
===================================================== */

function createTapMarker(position, normal) {

    clearTapMarker();

    const marker = document.createElement("div");

    marker.className = "coordinate-marker";

    marker.slot = "hotspot-coordinate";

    // model-viewer用の座標形式
    marker.dataset.position = position.toString();

    marker.dataset.normal = normal.toString();

    marker.innerHTML = `
        <div class="coordinate-dot"></div>
    `;

    viewer.appendChild(marker);

    tapMarker = marker;

}


/* =====================================================
   ホットスポット判定
===================================================== */

function isHotspotEvent(event) {

    const path = event.composedPath();

    return path.some(element => {

        if (!(element instanceof Element)) {
            return false;
        }

        return (
            element.classList.contains("hotspot") ||
            element.classList.contains("coordinate-marker")
        );

    });

}


/* =====================================================
   3Dモデル上の座標取得
===================================================== */

function handleViewerTap(event) {

    // モデル読み込み確認
    if (!viewer.loaded) {

        setCoordinateStatus(
            "3Dモデルを読み込んでいます。"
        );

        return;
    }

    // API確認
    if (
        typeof viewer.positionAndNormalFromPoint !==
        "function"
    ) {

        setCoordinateStatus(
            "座標取得機能が利用できません。"
        );

        console.error(
            "positionAndNormalFromPoint が見つかりません。"
        );

        return;
    }

    /*
       クリック位置からモデル表面の座標を取得。

       clientX / clientY はブラウザ画面上の座標。
       model-viewerのAPIにそのまま渡す。
    */

    const result =
        viewer.positionAndNormalFromPoint(
            event.clientX,
            event.clientY
        );

    // モデルに当たらなかった場合
    if (!result) {

        setCoordinateStatus(
            "モデル表面に当たりませんでした。"
        );

        return;
    }

    const position = result.position;
    const normal = result.normal;

    // 座標表示
    showTapCoordinates(position);

    // マーカー作成
    createTapMarker(position, normal);

    // 開発者ツール確認用
    console.log("取得座標:", {
        x: position.x,
        y: position.y,
        z: position.z
    });

    console.log("法線:", {
        x: normal.x,
        y: normal.y,
        z: normal.z
    });

}


/* =====================================================
   マウス・タッチ操作
===================================================== */

// 操作開始
viewer.addEventListener("pointerdown", event => {

    if (isHotspotEvent(event)) {
        pointerStart = null;
        return;
    }

    pointerStart = {
        x: event.clientX,
        y: event.clientY,
        pointerId: event.pointerId
    };

});


// 操作終了
viewer.addEventListener("pointerup", event => {

    if (!pointerStart) return;

    if (event.pointerId !== pointerStart.pointerId) {
        pointerStart = null;
        return;
    }

    if (isHotspotEvent(event)) {
        pointerStart = null;
        return;
    }

    const dx =
        event.clientX - pointerStart.x;

    const dy =
        event.clientY - pointerStart.y;

    const distance = Math.sqrt(
        dx * dx + dy * dy
    );

    pointerStart = null;

    // ドラッグ操作は座標取得しない
    if (distance > TAP_THRESHOLD) {
        return;
    }

    // タップ位置から座標取得
    handleViewerTap(event);

});


// 操作キャンセル
viewer.addEventListener("pointercancel", () => {

    pointerStart = null;

});


/* =====================================================
   標本切り替え
===================================================== */

function changeModel(id) {

    if (!specimens[id]) {

        console.error(
            "標本データがありません:",
            id
        );

        return;
    }

    currentSpecimenID = id;

    currentSpecimen = specimens[id];

    // モデルファイルの確認
    if (!currentSpecimen.file) {

        console.error(
            "モデルファイルのパスがありません:",
            currentSpecimen
        );

        setCoordinateStatus(
            "モデルファイルの設定を確認してください。"
        );

        return;
    }

    // 既存マーカー削除
    clearAllPins(viewer);

    // 座標リセット
    resetCoordinates();

    // 部位選択リセット
    clearActiveButton();

    currentPart = null;

    // モデル読み込み
    viewer.src = currentSpecimen.file;

    // 標本情報更新
    updateSpecimenInfo(currentSpecimen);

    // 部位ボタン再作成
    createPartButtons(
        panel,
        currentSpecimen,
        showPart
    );

    // 説明初期化
    showDefaultInfo(info);

    console.log(
        "標本切り替え:",
        currentSpecimenID,
        currentSpecimen.file
    );

}


/* =====================================================
   部位選択
===================================================== */

function showPart(partName) {

    // 同じ部位を選択した場合は解除
    if (currentPart === partName) {

        clearPin();

        clearActiveButton();

        currentPart = null;

        showDefaultInfo(info);

        return;
    }

    // 部位データ取得
    const part = getPartData(
        currentSpecimen,
        partName
    );

    if (!part) {

        console.error(
            "部位データがありません:",
            partName
        );

        return;
    }

    // 選択部位更新
    currentPart = partName;

    // 部位ピン表示
    createPin(
        viewer,
        part,
        selectedPart => {

            showDescription(
                info,
                selectedPart
            );

        }
    );

    // 説明表示
    showDescription(
        info,
        part
    );

}


/* =====================================================
   標本選択イベント
===================================================== */

if (modelSelect) {

    modelSelect.addEventListener("change", event => {

        changeModel(event.target.value);

    });

}


/* =====================================================
   モデル読み込みイベント
===================================================== */

viewer.addEventListener("load", () => {

    console.log(
        "モデル読み込み完了:",
        currentSpecimenID
    );

    setCoordinateStatus(
        "3Dモデルをタップしてください。"
    );

});


viewer.addEventListener("error", event => {

    console.error(
        "モデル読み込みエラー:",
        event
    );

    setCoordinateStatus(
        "モデルの読み込みに失敗しました。ファイルパスを確認してください。"
    );

});


/* =====================================================
   座標消去ボタン
===================================================== */

if (clearCoordinateButton) {

    clearCoordinateButton.addEventListener("click", () => {

        resetCoordinates();

    });

}


/* =====================================================
   カメラリセット
===================================================== */

if (resetCameraButton) {

    resetCameraButton.addEventListener("click", () => {

        viewer.cameraOrbit = "90deg 75deg 8m";

        viewer.fieldOfView = "40deg";

        clearPin();

        clearActiveButton();

        currentPart = null;

        resetCoordinates();

        showDefaultInfo(info);

    });

}


/* =====================================================
   背景色変更
===================================================== */

if (changeBackgroundButton) {

    changeBackgroundButton.addEventListener("click", () => {

        backgroundIsBlack = !backgroundIsBlack;

        viewer.style.background =
            backgroundIsBlack
                ? "#000000"
                : "#eeeeee";

    });

}


/* =====================================================
   自動回転
===================================================== */

if (toggleRotateButton) {

    toggleRotateButton.addEventListener("click", () => {

        rotateEnabled = !rotateEnabled;

        viewer.autoRotate = rotateEnabled;

    });

}


/* =====================================================
   初期化
===================================================== */

function initialize() {

    if (!viewer || !panel || !info) {

        console.error(
            "必要なHTML要素が見つかりません。"
        );

        return;
    }

    if (!currentSpecimen) {

        console.error(
            "初期標本データがありません。"
        );

        return;
    }

    // 標本情報
    updateSpecimenInfo(currentSpecimen);

    // 部位ボタン
    createPartButtons(
        panel,
        currentSpecimen,
        showPart
    );

    // 説明
    showDefaultInfo(info);

    // 座標
    resetCoordinates();

    // 自動回転状態
    viewer.autoRotate = rotateEnabled;

    console.log(
        "骨格標本3Dビュアー初期化完了"
    );

}


/* =====================================================
   外部操作用
===================================================== */

window.viewerApp = {

    viewer,

    specimens,

    changeModel,

    showPart,

    resetCoordinates,

    clearTapMarker,

    handleViewerTap

};


/* =====================================================
   起動
===================================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

} else {

    initialize();

}
