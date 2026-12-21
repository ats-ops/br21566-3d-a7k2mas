
/* =====================================================
   ui.js
   骨格標本3Dビューア UI制御
===================================================== */

let activeButton = null;


/* =====================================================
   DOMテキスト設定
===================================================== */

function setText(id, value) {

    const element = document.getElementById(id);

    if (!element) {
        console.warn(`要素が見つかりません: #${id}`);
        return;
    }

    element.textContent =
        value !== undefined && value !== null
            ? value
            : "未登録";

}


/* =====================================================
   標本情報表示
===================================================== */

export function updateSpecimenInfo(specimen) {

    if (!specimen) {
        console.error("標本データがありません。");
        return;
    }

    setText("specimen-name", specimen.name);
    setText("species", specimen.species);
    setText("specimen-id", specimen.id);
    setText("age", specimen.age);
    setText("sex", specimen.sex);
    setText("location", specimen.location);
    setText("date", specimen.date);
    setText("condition", specimen.condition);

}


/* =====================================================
   部位ボタン生成
===================================================== */

export function createPartButtons(
    panel,
    specimen,
    callback
) {

    if (!panel || !specimen || !specimen.parts) {

        console.error("部位ボタンの生成に失敗しました。");
        return;

    }

    // 既存ボタンを削除
    panel.innerHTML = "";

    // 選択状態をリセット
    activeButton = null;

    // 部位ボタン生成
    Object.keys(specimen.parts).forEach(partName => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "partButton";
        button.textContent = partName;

        // 部位選択
        button.addEventListener("click", () => {

            setActiveButton(button);

            if (typeof callback === "function") {
                callback(partName);
            }

        });

        panel.appendChild(button);

    });

}


/* =====================================================
   ボタン選択状態
===================================================== */

export function setActiveButton(button) {

    // 前のボタンの選択解除
    if (activeButton) {

        activeButton.classList.remove("active");

    }

    // 新しいボタンを選択
    activeButton = button;

    if (activeButton) {

        activeButton.classList.add("active");

    }

}


/* =====================================================
   選択解除
===================================================== */

export function clearActiveButton() {

    if (activeButton) {

        activeButton.classList.remove("active");

        activeButton = null;

    }

}


/* =====================================================
   説明表示
===================================================== */

export function showDescription(info, part) {

    if (!info || !part) {
        console.warn("部位説明を表示できません。");
        return;
    }

    // 説明内容
    const title = document.createElement("h2");
    title.textContent = part.name || "部位情報";

    const description = document.createElement("p");
    description.textContent = part.text || "説明は登録されていません。";

    // 表示更新
    info.innerHTML = "";

    info.appendChild(title);
    info.appendChild(description);

}


/* =====================================================
   初期説明
===================================================== */

export function showDefaultInfo(info) {

    if (!info) return;

    info.innerHTML = "";

    const title = document.createElement("h2");
    title.textContent = "操作方法";

    const description = document.createElement("p");

    description.textContent =
        "左側の部位ボタンを選択すると、該当部位にピンと説明が表示されます。";

    info.appendChild(title);
    info.appendChild(description);

}


/* =====================================================
   部位情報取得
===================================================== */

export function getPartData(specimen, partName) {

    if (!specimen || !specimen.parts) {

        console.warn("標本の部位データがありません。");
        return null;

    }

    const part = specimen.parts[partName];

    if (!part) {

        console.warn(`部位データが見つかりません: ${partName}`);
        return null;

    }

    return part;

}


/* =====================================================
   部位ボタンの選択状態取得
===================================================== */

export function getActiveButton() {

    return activeButton;

}


/* =====================================================
   UI全体リセット
===================================================== */

export function resetUI(panel, info) {

    clearActiveButton();

    if (panel) {
        panel.innerHTML = "";
    }

    if (info) {
        showDefaultInfo(info);
    }

}
