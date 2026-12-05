const widthInput = document.getElementById("width");
const heightInput = document.getElementById("height");
const angleSlider = document.getElementById("angle");
const angleNumber = document.getElementById("angleNumber");
const angleOutput = document.getElementById("angleOutput");
const photoShape = document.getElementById("photoShape");
const cropShape = document.getElementById("cropShape");
const previewStage = document.getElementById("previewStage");
const safeBufferCard = document.getElementById("safeBufferCard");
const modeButtons = document.querySelectorAll(".mode-btn");
const nudgeButtons = document.querySelectorAll(".nudge-btn[data-delta]");

let currentMode = "locked";
let latest = null;

function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return a || 1;
}

function lockedRatioCrop(w, h, degrees) {
  const alpha = (Math.abs(degrees) * Math.PI) / 180;
  if (alpha < 1e-12) return { width: w, height: h };

  const ratio = Math.max(w, h) / Math.min(w, h);
  const k = Math.cos(alpha) + ratio * Math.sin(alpha);
  return {
    width: w / k,
    height: h / k
  };
}

function freeRatioCrop(w, h, degrees) {
  const theta = (Math.abs(degrees) * Math.PI) / 180;
  if (theta < 1e-12) return { width: w, height: h };

  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const shortSide = Math.min(w, h);
  const longSide = Math.max(w, h);

  if (shortSide / longSide <= 2 * s * c) {
    const side = shortSide / (2 * s);
    return { width: side, height: side };
  }

  const denominator = c * c - s * s;
  return {
    width: (w * c - h * s) / denominator,
    height: (h * c - w * s) / denominator
  };
}

function copyToClipboard(text, onSuccess) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
  } else {
    fallbackCopy(text, onSuccess);
  }
}

function fallbackCopy(text, onSuccess) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand("copy");
    onSuccess();
  } catch (err) {
    // Ignore clipboard errors gracefully
  }
  document.body.removeChild(textArea);
}

function updatePreview(w, h, cropW, cropH, angle) {
  const stageWidth = previewStage.clientWidth || 400;
  const stageHeight = previewStage.clientHeight || 360;
  const maxWidth = stageWidth * 0.48;
  const maxHeight = stageHeight * 0.72;
  const scale = Math.min(maxWidth / w, maxHeight / h);
  const displayWidth = w * scale;
  const displayHeight = h * scale;

  photoShape.style.width = `${displayWidth}px`;
  photoShape.style.height = `${displayHeight}px`;
  photoShape.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;

  cropShape.style.width = `${displayWidth * (cropW / w)}px`;
  cropShape.style.height = `${displayHeight * (cropH / h)}px`;
}

function calculate() {
  const w = Number(widthInput.value);
  const h = Number(heightInput.value);
  const angle = Number(angleNumber.value);
  const validation = document.getElementById("validation");

  angleOutput.textContent = `${angle.toFixed(2)}°`;
  angleSlider.value = Math.max(-45, Math.min(45, angle));

  if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(angle) ||
      w <= 0 || h <= 0 || Math.abs(angle) >= 45) {
    validation.textContent = "Enter positive image dimensions and an angle between −45° and +45° (exclusive).";
    ["cropWidth", "cropHeight", "widthLost", "heightLost", "retained"].forEach(id => {
      document.getElementById(id).textContent = "—";
    });
    latest = null;
    return;
  }

  validation.textContent = "";

  const divisor = gcd(Math.round(w), Math.round(h));
  const rw = Math.max(1, Math.round(w / divisor));
  const rh = Math.max(1, Math.round(h / divisor));
  const ratioStr = `${rw}:${rh}`;
  document.getElementById("aspectRatioLabel").textContent = ratioStr;

  if (currentMode === "locked") {
    const crop = lockedRatioCrop(w, h, angle);
    const rawW = Math.min(w, crop.width);
    const nMax = Math.max(1, Math.floor((rawW + 1e-9) / rw));
    const maxW = nMax * rw;
    const maxH = nMax * rh;

    const nSafe = Math.abs(angle) < 1e-9 ? nMax : Math.max(1, nMax - 1);
    const safeW = nSafe * rw;
    const safeH = nSafe * rh;

    safeBufferCard.classList.remove("hidden");
    document.getElementById("safeIntegerVal").textContent = `${safeW.toLocaleString("en-US")} × ${safeH.toLocaleString("en-US")} px`;

    document.getElementById("cropWidth").textContent = maxW.toLocaleString("en-US");
    document.getElementById("cropHeight").textContent = maxH.toLocaleString("en-US");
    document.getElementById("cropWidthSub").textContent = `EXACT ${ratioStr} PIXELS`;
    document.getElementById("cropHeightSub").textContent = `EXACT ${ratioStr} PIXELS`;

    const lostW = Math.max(0, w - maxW);
    const lostH = Math.max(0, h - maxH);
    const retained = ((maxW * maxH) / (w * h)) * 100;

    document.getElementById("widthLost").textContent = `${Math.round(lostW).toLocaleString("en-US")} px`;
    document.getElementById("heightLost").textContent = `${Math.round(lostH).toLocaleString("en-US")} px`;
    document.getElementById("retained").textContent = `${retained.toFixed(2)}%`;

    document.getElementById("formulaTitle").textContent = "Largest centered rectangle";
    document.getElementById("formulaDesc").textContent = "Divides W and H by k = cos(θ) + (max/min)·sin(θ) and snaps to the largest exact integer multiple of your aspect ratio inside the rotated boundary.";

    latest = {
      width: maxW,
      height: maxH,
      safeWidth: safeW,
      safeHeight: safeH,
      angle
    };

    updatePreview(w, h, maxW, maxH, angle);
  } else {
    const crop = freeRatioCrop(w, h, angle);
    const cw = Math.min(w, crop.width);
    const ch = Math.min(h, crop.height);
    const outW = Math.max(1, Math.floor(cw + 1e-9));
    const outH = Math.max(1, Math.floor(ch + 1e-9));

    safeBufferCard.classList.add("hidden");

    document.getElementById("cropWidth").textContent = outW.toLocaleString("en-US");
    document.getElementById("cropHeight").textContent = outH.toLocaleString("en-US");
    document.getElementById("cropWidthSub").textContent = "PIXELS";
    document.getElementById("cropHeightSub").textContent = "PIXELS";

    const lostW = Math.max(0, w - outW);
    const lostH = Math.max(0, h - outH);
    const retained = ((outW * outH) / (w * h)) * 100;

    document.getElementById("widthLost").textContent = `${Math.round(lostW).toLocaleString("en-US")} px`;
    document.getElementById("heightLost").textContent = `${Math.round(lostH).toLocaleString("en-US")} px`;
    document.getElementById("retained").textContent = `${retained.toFixed(2)}%`;

    document.getElementById("formulaTitle").textContent = "Largest centered rectangle (free aspect ratio)";
    document.getElementById("formulaDesc").textContent = "Maximizes total inscribed rectangular area inside the rotated frame without constraining the width-to-height ratio.";

    latest = {
      width: outW,
      height: outH,
      safeWidth: outW,
      safeHeight: outH,
      angle
    };

    updatePreview(w, h, outW, outH, angle);
  }
}

[widthInput, heightInput, angleNumber].forEach(el => el.addEventListener("input", calculate));

angleSlider.addEventListener("input", () => {
  angleNumber.value = Number(angleSlider.value).toFixed(2);
  calculate();
});

nudgeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const delta = Number(btn.dataset.delta);
    const current = Number(angleNumber.value) || 0;
    const next = Math.max(-44.99, Math.min(44.99, Math.round((current + delta) * 100) / 100));
    angleNumber.value = next.toFixed(2).replace(/\.00$/, "");
    angleSlider.value = next;
    calculate();
  });
});

document.getElementById("resetAngle").addEventListener("click", () => {
  angleNumber.value = "0";
  angleSlider.value = "0";
  calculate();
});

document.getElementById("swapDimensions").addEventListener("click", () => {
  const temp = widthInput.value;
  widthInput.value = heightInput.value;
  heightInput.value = temp;
  calculate();
});

modeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    modeButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    calculate();
  });
});

const copyResetTimers = new WeakMap();
document.querySelectorAll("[data-copy-target]").forEach(btn => {
  btn.dataset.defaultLabel = btn.textContent.trim();
  btn.addEventListener("click", () => {
    if (!latest) return;
    const target = btn.dataset.copyTarget;
    let textToCopy = "";

    if (target === "max-w") textToCopy = String(latest.width);
    else if (target === "max-h") textToCopy = String(latest.height);
    else if (target === "max-both") textToCopy = `${latest.width} × ${latest.height}`;
    else if (target === "safe-w") textToCopy = String(latest.safeWidth);
    else if (target === "safe-h") textToCopy = String(latest.safeHeight);
    else if (target === "safe-both") textToCopy = `${latest.safeWidth} × ${latest.safeHeight}`;

    copyToClipboard(textToCopy, () => {
      if (copyResetTimers.has(btn)) {
        clearTimeout(copyResetTimers.get(btn));
      }
      btn.classList.add("copied");
      btn.textContent = "Copied ✓";
      const timer = setTimeout(() => {
        btn.classList.remove("copied");
        btn.textContent = btn.dataset.defaultLabel;
      }, 1500);
      copyResetTimers.set(btn, timer);
    });
  });
});

window.addEventListener("resize", calculate);
calculate();