
/* =====================================================
   viewer.js
   骨格標本3Dビュアー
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
const controlArea = document.querySelector(".control-area");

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

const resetCameraButton =
    document.querySelector("#reset-camera");

const changeBackgroundButton =
    document.querySelector("#change-bg");

const toggleRotateButton =
    document.querySelector("#toggle-rotate");


/* =====================================================
   初期状態
===================================================== */

let currentSpecimenID = "3593";
let currentSpecimen = specimens[currentSpecimenID];

let currentPart = null;

let tapMarker = null;

let pointerStart = null;

let backgroundIsBlack = true;
let rotateEnabled = true;

const TAP_THRESHOLD = 8;


/* =====================================================
   座標表示
===================================================== */

function setCoordinateStatus(message) {

    if (coordinateStatus) {
        coordinateStatus.textContent = message;
    }

}


function clearTapMarker() {

    if (tapMarker) {
        tapMarker.remove();
        tapMarker = null;
    }

}


function resetCoordinates() {

    clearTapMarker();

    if (coordinateX) coordinateX.textContent = "---";
    if (coordinateY) coordinateY.textContent = "---";
    if (coordinateZ) coordinateZ.textContent = "---";

    setCoordinateStatus(
        "3Dモデルをタップしてください。"
    );

}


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

    setCoordinateStatus(
        "モデル表面の座標を取得しました。"
    );

}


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
   タップ判定
===================================================== */

function isHotspotEvent(event) {

    return event.composedPath().some(element => {

        if (!(element instanceof Element)) {
            return false;
        }

        return (
            element.classList.contains("hotspot") ||
            element.classList.contains("coordinate-marker")
        );

    });

}


function handleViewerTap(event) {

    if (!viewer.loaded) {

        setCoordinateStatus(
            "モデルを読み込んでいます。"
        );

        return;
    }

    if (
        typeof viewer.positionAndNormalFromPoint !== "function"
    ) {

        setCoordinateStatus(
            "座標取得機能が利用できません。"
        );

        console.error(
            "positionAndNormalFromPoint が見つかりません。"
        );

        return;
    }

    const result =
        viewer.positionAndNormalFromPoint(
            event.clientX,
            event.clientY
        );

    if (!result) {

        setCoordinateStatus(
            "モデル表面をタップしてください。"
        );

        return;
    }

    const position = result.position;
    const normal = result.normal;

    showTapCoordinates(position);

    createTapMarker(position, normal);

    console.log("取得座標:", {
        x: position.x,
        y: position.y,
        z: position.z
    });

}


/* =====================================================
   ポインター操作
===================================================== */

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

    // ドラッグ操作は無視
    if (distance > TAP_THRESHOLD) {
        return;
    }

    handleViewerTap(event);

});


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

    // GLBファイルのパスを確認
    if (!currentSpecimen.file) {

        console.error(
            "モデルファイルのパスがありません:",
            currentSpecimen
        );

        return;
    }

    // マーカー削除
    clearAllPins(viewer);
    resetCoordinates();

    // 部位選択解除
    clearActiveButton();
    currentPart = null;

    // モデル切り替え
    viewer.src = currentSpecimen.file;

    // 標本情報更新
    updateSpecimenInfo(currentSpecimen);

    // 部位ボタン更新
    createPartButtons(
        panel,
        currentSpecimen,
        showPart
    );

    // 説明リセット
    showDefaultInfo(info);

    console.log(
        "モデル切り替え:",
        currentSpecimenID,
        currentSpecimen.file
    );

}


/* =====================================================
   標本切り替えボタン生成
===================================================== */

function createSpecimenSwitchButtons() {

    if (!controlArea) return;

    const switchArea = document.createElement("div");

    switchArea.id = "specimen-switch-area";

    switchArea.innerHTML = `
        <h2>標本切り替え</h2>

        <button
            type="button"
            class="specimen-switch-button"
            data-specimen="3593">
            3593 ヒグマ頭骨
        </button>

        <button
            type="button"
            class="specimen-switch-button"
            data-specimen="4127">
            4127 ツキノワグマ頭骨
        </button>
    `;

    // 部位パネルの前に配置
    if (panel && panel.parentNode === controlArea) {
        controlArea.insertBefore(switchArea, panel);
    } else {
        controlArea.prepend(switchArea);
    }

    const buttons =
        switchArea.querySelectorAll(
            ".specimen-switch-button"
        );

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            changeModel(button.dataset.specimen);

            updateSwitchButtonState();

        });

    });

    updateSwitchButtonState();

}


/* =====================================================
   切り替えボタンの選択状態
===================================================== */

function updateSwitchButtonState() {

    const buttons = document.querySelectorAll(
        ".specimen-switch-button"
    );

    buttons.forEach(button => {

        const selected =
            button.dataset.specimen === currentSpecimenID;

        button.classList.toggle("active", selected);

    });

}


/* =====================================================
   部位選択
===================================================== */

function showPart(partName) {

    if (currentPart === partName) {

        clearPin();
        clearActiveButton();

        currentPart = null;

        showDefaultInfo(info);

        return;
    }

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

    currentPart = partName;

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

    showDescription(info, part);

}


/* =====================================================
   座標消去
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
        "モデルの読み込みに失敗しました。"
    );

});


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

    // 初期モデルを設定
    viewer.src = currentSpecimen.file;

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

    // 標本切り替えボタン
    createSpecimenSwitchButtons();

    // 自動回転
    viewer.autoRotate = rotateEnabled;

    console.log(
        "骨格標本3Dビュアー初期化完了"
    );

}


/* =====================================================
   外部操作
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
