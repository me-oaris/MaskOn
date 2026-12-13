import {
    FilesetResolver,
    FaceLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/+esm";

const video = document.getElementById("webcam");
const canvas = document.getElementById("output");
const ctx = canvas.getContext("2d");
const buttonCont = document.getElementById("buttons");
const selected = ["-translate-y-1.5","scale-105","ring-2","ring-amber-300", "z-10"]

let faceMarker = null;

const spiderImg = new Image();
spiderImg.src = "./assets/filters/spiderman.png"
const ironmanImg = new Image();
ironmanImg.src = "./assets/filters/ironman.png"
const drdoomImg = new Image();
drdoomImg.src = "./assets/filters/drdoom.png"
const blackpantherImg = new Image();
blackpantherImg.src = "./assets/filters/blackpanther.png"
const hulkImg = new Image();
hulkImg.src = "./assets/filters/hulk.png"

async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
    });
    video.srcObject = stream;
    await video.play();

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
}

async function initTracker() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm"
    );

    faceMarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        },
        runningMode: "VIDEO",
        numFaces: 1,
        minFaceDetectionConfidence: 0.6,
        minFacePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
    });
}

function clamp(val, min , max) {
    return Math.max(min, Math.min(max, val));
}

function getFace(lm, w, h) {
    const leftEye = lm[33];
    const rightEye = lm[263];
    const noseBridge = lm[168];
    const noseTip = lm[1];
    const leftCheek = lm[234];
    const rightCheek = lm[454];

    const lX = leftEye.x * w;
    const lY = leftEye.y * h;

    const rX = rightEye.x * w;
    const rY = rightEye.y * h;

    const eyeDis = Math.hypot(rX - lX, rY - lY);
    const roll = Math.atan2(rY - lY, rX - lX);

    const cheekMidX = (leftCheek.x + rightCheek.x) * 0.5;
    const cheekMidY = (leftCheek.y + rightCheek.y) * 0.5;
    const cheekSpan = Math.max(0.05, Math.abs(rightCheek.x - leftCheek.x) * 0.5);
    const yawNormal = clamp((noseTip.x - cheekMidX) / cheekSpan, -1,1);
    const yawSquash = Math.max(0.55, 1 - Math.abs(yawNormal) * 0.35);

    return {
        eyeDis,
        roll,
        yawSquash,
        centerX: noseBridge.x * w,
        centerY: noseBridge.y * h + eyeDis * 0.15,
    }
    
}

let activeFilter = "none";

const filters = {
    none: {
        label: "None",
        draw() {},
    },

    spiderman: {
        label:"Spiderman",
        banner: "./assets/banners/spiderman.png",
        draw(ctx, lm, w, h, metrics) {
            const aspect = spiderImg.naturalHeight / spiderImg.naturalWidth;
            const mw = metrics.eyeDis * 2.5;
            const mh = mw * aspect;

            ctx.save();
            ctx.translate(metrics.centerX, metrics.centerY);
            ctx.rotate(metrics.roll);
            ctx.scale(metrics.yawSquash, 1);

            ctx.drawImage(spiderImg, -mw * 0.5, -mh * 0.45, mw, mh);
            ctx.restore()
        }
    },

    ironman : {
        label:"Ironman",
        banner: "./assets/banners/ironman.png",
        draw(ctx, lm, w, h, metrics) {
            const aspect = ironmanImg.naturalHeight / ironmanImg.naturalWidth;
            const mw = metrics.eyeDis * 2.5;
            const mh = mw * aspect;

            ctx.save();
            ctx.translate(metrics.centerX, metrics.centerY);
            ctx.rotate(metrics.roll);
            ctx.scale(metrics.yawSquash, 1);

            ctx.drawImage(ironmanImg, -mw * 0.5, -mh * 0.43, mw, mh);
            ctx.restore()
        }
    },

    drdoom : {
        label:"DrDoom",
        banner: "./assets/banners/drdoom.png",
        draw(ctx, lm, w, h, metrics) {
            const aspect = drdoomImg.naturalHeight / drdoomImg.naturalWidth;
            const mw = metrics.eyeDis * 2.5;
            const mh = mw * aspect;

            ctx.save();
            ctx.translate(metrics.centerX, metrics.centerY);
            ctx.rotate(metrics.roll);
            ctx.scale(metrics.yawSquash, 1);

            ctx.drawImage(drdoomImg, -mw * 0.5, -mh * 0.43, mw, mh);
            ctx.restore()
        }
    },

    blackpanther : {
        label:"BlackPanther",
        banner: "./assets/banners/blackpanther.png",
        draw(ctx, lm, w, h, metrics) {
            const aspect = blackpantherImg.naturalHeight / blackpantherImg.naturalWidth;
            const mw = metrics.eyeDis * 2.5;
            const mh = mw * aspect;

            ctx.save();
            ctx.translate(metrics.centerX, metrics.centerY);
            ctx.rotate(metrics.roll);
            ctx.scale(metrics.yawSquash, 1);

            ctx.drawImage(blackpantherImg, -mw * 0.5, -mh * 0.43, mw, mh);
            ctx.restore()
        }
    },

    hulk : {
        label:"Hulk",
        banner: "./assets/banners/hulk.png",
        draw(ctx, lm, w, h, metrics) {
            const aspect = hulkImg.naturalHeight / hulkImg.naturalWidth;
            const mw = metrics.eyeDis * 2.5;
            const mh = mw * aspect;

            ctx.save();
            ctx.translate(metrics.centerX, metrics.centerY);
            ctx.rotate(metrics.roll);
            ctx.scale(metrics.yawSquash, 1);

            ctx.drawImage(hulkImg, -mw * 0.5, -mh * 0.43, mw, mh);
            ctx.restore()
        }
    },
}

function syncButtons() {
    const buttons = buttonCont.querySelectorAll("button");

    buttons.forEach((btn) => {
        const isSelected = btn.dataset.filterKey === activeFilter;
        selected.forEach((cls) => btn.classList.toggle(cls, isSelected));
    });
}

function loadButtons() {
    const buttons = buttonCont.querySelectorAll("button");
    const filterKeys = ["spiderman","ironman","drdoom","blackpanther","hulk"];

    buttons.forEach((btn, i) => {
        const key = filterKeys[i];
        btn.dataset.filterKey = key;
        btn.textContent = "";
        btn.style.backgroundImage = `url("${filters[key].banner}")`;
        btn.style.backgroundSize = "100% 100%";
        btn.style.backgroundPosition = "center";
        btn.addEventListener("click", () => {
            activeFilter = key;
            syncButtons();
        })
    })
    syncButtons();
}

function renderLoop() {
    if (
        video.videoWidth && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)
    ) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
    }

    ctx.clearRect(0,0, canvas.width, canvas.height);

    if (faceMarker && video.readyState >= 2) {
        const res = faceMarker.detectForVideo(video, performance.now());
        const lm = res.faceLandmarks?.[0];

        if (lm) {
            const metrics = getFace(lm,canvas.width, canvas.height);
            filters[activeFilter]?.draw(ctx, lm, canvas.width, canvas.height, metrics);
        }
    }

    requestAnimationFrame(renderLoop);
}

async function main() {
        loadButtons()
        await startCamera();
        await initTracker();
        console.log("Camera Ready!");
        requestAnimationFrame(renderLoop);
}
main();