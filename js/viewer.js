
/* =====================================================
   viewer.js
   骨格標本3Dビューア
   ・標本切り替え
   ・部位選択
   ・ホットスポット表示
   ・3Dモデル上のタップ座標取得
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
const modelSelect = document.querySelector("#model-select");

// 座標表示用DOM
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


/* =====================================================
   初期状態
===================================================== */

let currentSpecimenID = "3593";
let currentSpecimen = specimens[currentSpecimenID];

let currentPart = null;

// 座標マーカー
let tapMarker = null;

// ポインター操作の記録
let pointerStart = null;

// ドラッグとタップの判定距離
const TAP_THRESHOLD = 8;


/* =====================================================
   座標表示関連
===================================================== */

/**
 * 座標マーカーを削除
 */
function clearTapMarker() {

    if (tapMarker) {
        tapMarker.remove();
        tapMarker = null;
    }

}


/**
 * 座標表示を初期状態に戻す
 */
function resetCoordinates() {

    clearTapMarker();

    if (coordinateStatus) {
        coordinateStatus.textContent =
            "3Dモデルをタップしてください。";
    }

    if (coordinateX) coordinateX.textContent = "---";
    if (coordinateY) coordinateY.textContent = "---";
    if (coordinateZ) coordinateZ.textContent = "---";

}


/**
 * 座標を画面に表示
 */
function showTapCoordinates(position) {

    if (!position) return;

    if (coordinateX) {
        coordinateX.textContent = position.x.toFixed(5);
    }

    if (coordinateY) {
        coordinateY.textContent = position.y.toFixed(5);
    }

    if (coordinateZ) {
        coordinateZ.textContent = position.z.toFixed(5);
    }

    if (coordinateStatus) {
        coordinateStatus.textContent =
            "モデル上の座標を取得しました。";
    }

}


/**
 * 取得位置にマーカーを作成
 */
function createTapMarker(position, normal) {

    clearTapMarker();

    const marker = document.createElement("div");

    marker.className = "coordinate-marker";
    marker.slot = "hotspot-coordinate";

    marker.dataset.position = position.toString();
    marker.dataset.normal = normal.toString();

    marker.innerHTML = `
        <div class="coordinate-dot"></div>
    `;

    viewer.appendChild(marker);

    tapMarker = marker;

}


/* =====================================================
   タップ対象の判定
===================================================== */

/**
 * 部位ボタンなどの操作を座標取得から除外
 */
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


/**
 * モデル上の座標を取得
 */
function handleViewerTap(event) {

    if (!viewer) return;

    // モデルの読み込み確認
    if (!viewer.loaded) {

        if (coordinateStatus) {
            coordinateStatus.textContent =
                "モデルを読み込んでいます。";
        }

        return;
    }

    // 座標取得APIの存在確認
    if (
        typeof viewer.positionAndNormalFromPoint !== "function"
    ) {

        if (coordinateStatus) {
            coordinateStatus.textContent =
                "座標取得機能を利用できません。";
        }

        console.error(
            "positionAndNormalFromPoint が利用できません。"
        );

        return;
    }

    /*
     * クリック位置からモデル上の座標を取得
     *
     * clientX / clientY は画面上の座標。
     * model-viewerのAPIに渡す。
     */

    const result = viewer.positionAndNormalFromPoint(
        event.clientX,
        event.clientY
    );

    // モデルに当たっていない場合
    if (!result) {

        if (coordinateStatus) {
            coordinateStatus.textContent =
                "モデルに当たりませんでした。モデル表面をタップしてください。";
        }

        return;
    }

    const position = result.position;
    const normal = result.normal;

    // 座標表示
    showTapCoordinates(position);

    // マーカー表示
    createTapMarker(position, normal);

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
   ポインター操作
   マウス・タッチ両方に対応
===================================================== */

/**
 * 操作開始位置を記録
 */
viewer.addEventListener("pointerdown", (event) => {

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


/**
 * 操作終了時にタップかドラッグかを判定
 */
viewer.addEventListener("pointerup", (event) => {

    if (!pointerStart) return;

    if (event.pointerId !== pointerStart.pointerId) {
        pointerStart = null;
        return;
    }

    // ホットスポット操作は除外
    if (isHotspotEvent(event)) {
        pointerStart = null;
        return;
    }

    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;

    const distance = Math.sqrt(
        dx * dx + dy * dy
    );

    pointerStart = null;

    // カメラ操作によるドラッグは無視
    if (distance > TAP_THRESHOLD) {
        return;
    }

    // モデル上の座標を取得
    handleViewerTap(event);

});


/**
 * ポインター操作がキャンセルされた場合
 */
viewer.addEventListener("pointercancel", () => {

    pointerStart = null;

});


/* =====================================================
   標本切り替え
===================================================== */

function changeModel(id) {

    if (!specimens[id]) {
        console.error("標本データがありません:", id);
        return;
    }

    currentSpecimenID = id;
    currentSpecimen = specimens[id];

    // モデル変更
    viewer.src = currentSpecimen.model;

    // ホットスポット削除
    clearAllPins(viewer);

    // 座標マーカー削除
    resetCoordinates();

    // 選択状態をリセット
    clearActiveButton();

    currentPart = null;

    // 標本情報更新
    updateSpecimenInfo(currentSpecimen);

    // 部位ボタン再作成
    createPartButtons(
        panel,
        currentSpecimen,
        showPart
    );

    // 説明欄を初期化
    showDefaultInfo(info);

}


/* =====================================================
   部位選択
===================================================== */

function showPart(partName) {

    // 同じ部位を再選択した場合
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
            "部位データが見つかりません:",
            partName
        );

        return;
    }

    currentPart = partName;

    // 部位マーカー作成
    createPin(
        viewer,
        part,
        (selectedPart) => {

            showDescription(
                selectedPart,
                info
            );

        }
    );

    // 部位説明表示
    showDescription(part, info);

}


/* =====================================================
   標本選択イベント
===================================================== */

if (modelSelect) {

    modelSelect.addEventListener("change", (event) => {

        changeModel(event.target.value);

    });

}


/* =====================================================
   モデル読み込みイベント
===================================================== */

viewer.addEventListener("load", () => {

    console.log(
        "3Dモデル読み込み完了:",
        currentSpecimenID
    );

    if (coordinateStatus) {
        coordinateStatus.textContent =
            "3Dモデルをタップしてください。";
    }

});


viewer.addEventListener("error", (event) => {

    console.error("モデル読み込みエラー:", event);

    if (coordinateStatus) {
        coordinateStatus.textContent =
            "モデルの読み込みに失敗しました。";
    }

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

const resetCameraButton =
    document.querySelector("#reset-camera");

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

const changeBackgroundButton =
    document.querySelector("#change-bg");

let backgroundIsBlack = true;

if (changeBackgroundButton) {

    changeBackgroundButton.addEventListener("click", () => {

        backgroundIsBlack = !backgroundIsBlack;

        viewer.style.background = backgroundIsBlack
            ? "#000000"
            : "#eeeeee";

    });

}


/* =====================================================
   自動回転
===================================================== */

const toggleRotateButton =
    document.querySelector("#toggle-rotate");

let rotateEnabled = true;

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

    if (!currentSpecimen) {
        console.error("初期標本データがありません。");
        return;
    }

    updateSpecimenInfo(currentSpecimen);

    createPartButtons(
        panel,
        currentSpecimen,
        showPart
    );

    showDefaultInfo(info);

    resetCoordinates();

    console.log("骨格標本3Dビュアー初期化完了");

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
