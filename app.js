import {
    FilesetResolver,
    PoseLandmarker,
    DrawingUtils,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/+esm"
const video = document.getElementById("webcam");
const canvas = document.getElementById("output");
const ctx = canvas.getContext("2d");
const draw = new DrawingUtils(ctx);

let poseMarker = null;

async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: {
            width: 1280,
            height: 720,
            facingMode: "user"
        }
    })

    video.srcObject = stream;
    await video.play()

    canvas.width = video.width || 1280;
    canvas.height = video.height || 720;
}

async function initTrack() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm"
    )

    poseMarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions : {
            modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
    });
}

function renderTracker() {
    if (video.videoWidth && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (poseMarker) {
        const frames = poseMarker.detectForVideo(video, performance.now());
        const poses = frames.landmarks?.[0];

        if (poses) {
            draw.drawConnectors(poses, PoseLandmarker.POSE_CONNECTIONS, {
                color: "#ffffff",
                lineWidth: 2,
            })
            draw.drawLandmarks(poses, {
                color: "#fff000",
                radius: 2,
            })
        }
    }
    requestAnimationFrame(renderTracker);
}

async function main() {
    try {
        await startCamera();
        await initTrack();
        requestAnimationFrame(renderTracker);
    } catch {
        console.log("Faah")
    }
}

main();