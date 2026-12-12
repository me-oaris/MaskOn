import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/+esm";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
    FilesetResolver,
    PoseLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/+esm"
const video = document.getElementById("webcam");
const canvas = document.getElementById("output");

let poseMarker = null;
let spiderModel = null;

const scene = new THREE.Scene();
const camera3D = new THREE.PerspectiveCamera(45, 16/9, 0.01, 100)
camera3D.position.set(0,0,2.5);

const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.AmbientLight(0xffffff, 1.4));
const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(2,3,4);
scene.add(dirLight)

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

    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    canvas.width = w;
    canvas.height = h;
    camera3D.aspect = w/h;
    camera3D.updateProjectionMatrix();
    renderer.setSize(w,h,false);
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

const bones = {};
const restQuats = {}

async function loadSpiderman() {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync("./assets/spiderman/scene.gltf");
    spiderModel = gltf.scene;
    scene.add(spiderModel);

    const box = new THREE.Box3().setFromObject(spiderModel);
    const size = box.getSize(new THREE.Vector3());
    console.log("Spiderman Loaded!, Size:", size);

    spiderModel.traverse((obj) => {
        if (!obj.isBone || !obj.name) return;
        const keys = [
            "mixamorigHips",
            "mixamorigSpine",
            "mixamorigNeck",
            "mixamorigHead",
            "mixamorigLeftArm",
            "mixamorigLeftForeArm",
            "mixamorigRightArm",
            "mixamorigRightForeArm",
        ];
        for (const k of keys) {
            if (obj.name.startsWith(k) && !bones[k]) {
                bones[k] = obj;
            }
        }
    });
    console.log("Mapped Bones:", Object.keys(bones));

    for (const [k, bone] of Object.entries(bones)) {
        if (bone) {
            restQuats[k] = bone.quaternion.clone();
        }    
    }
}

const ls = new THREE.Vector3();
const rs = new THREE.Vector3();
const mid = new THREE.Vector3();
const targetPos = new THREE.Vector3();
const targetScale = new THREE.Vector3();

function toScenePos(lm, target, zScale = -1.5) {
    return target.set(
        (lm.x - 0.5) * 2.4,
        -(lm.y - 0.5) * 1.8,
        (lm.z ?? 0) * zScale
    );
}

function renderTracker() {
    if (video.videoWidth && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        camera3D.aspect = canvas.width/canvas.height;
        camera3D.updateProjectionMatrix();
        renderer.setSize(canvas.width, canvas.height, false); 
    }
    if (poseMarker) {
        const frames = poseMarker.detectForVideo(video, performance.now());
        const poses = frames.landmarks?.[0];

        if (poses && spiderModel) {
            const leftShoulder = poses[11];
            const rightShoulder = poses[12];

            if (leftShoulder && rightShoulder) {
                toScenePos(leftShoulder, ls);
                toScenePos(rightShoulder, rs);
                
                mid.addVectors(ls,rs).multiplyScalar(0.5);
                targetPos.set(mid.x, mid.y - 0.65, mid.z);
                spiderModel.position.lerp(targetPos, 0.25);

                const shoulderDist = Math.hypot(
                    rightShoulder.x - leftShoulder.x,
                    rightShoulder.y - leftShoulder.y
                );

                const scale = THREE.MathUtils.clamp(shoulderDist * 2.8, 0.25, 0.95);
                targetScale.set(scale, scale, scale);
                spiderModel.scale.lerp(targetScale, 0.25);

                for (const [k,bone] of Object.entries(bones)) {
                    if (bone && restQuats[k]) {
                        bone.quaternion.copy(restQuats[k]);
                    }
                }

                const shoulderRoll = THREE.MathUtils.clamp(
                    Math.atan2(
                        rightShoulder.y - leftShoulder.y,
                        rightShoulder.x - leftShoulder.x
                    ),
                    -0.4,
                    0.4
                );

                const nose = poses[0];

            if (bones.mixamorigHead) {
                bones.mixamorigHead.rotateZ(-shoulderRoll * 0.45);
                if (nose) {
                    const shoulderCenterX = (leftShoulder.x + rightShoulder.x) * 0.5;
                    const shoulderCenterY = (leftShoulder.y + rightShoulder.y) * 0.5;
                    const headYaw = THREE.MathUtils.clamp((nose.x - shoulderCenterX) * 2.2, -0.45, 0.45);
                    const headPitch = THREE.MathUtils.clamp((nose.y - (shoulderCenterY - 0.16)) * 1.8, -0.35, 0.35);
                    bones.mixamorigHead.rotateY(headYaw);
                    bones.mixamorigHead.rotateX(headPitch);
                }
            }

                const leftElbow = poses[13];
                const rightElbow = poses[14];

                if (leftShoulder && leftElbow && bones.mixamorigLeftArm && restQuats.mixamorigLeftArm) {
                    const dx = leftElbow.x - leftShoulder.x;
                    const dy = leftElbow.y - leftShoulder.y;
                    const liftAngle = THREE.MathUtils.clamp(
                        Math.atan2(-dy, Math.abs(dx) + 1e-5),
                        -0.8,
                        1.4
                    );
                    bones.mixamorigLeftArm.rotateZ(liftAngle);
                }

                if (rightShoulder && rightElbow && bones.mixamorigRightArm && restQuats.mixamorigRightArm) {
                    const dx = rightElbow.x - rightShoulder.x;
                    const dy = rightElbow.y - rightShoulder.y;
                    const liftAngle = THREE.MathUtils.clamp(
                        Math.atan2(-dy, Math.abs(dx) + 1e-5),
                        -0.8,
                        1.4
                    );
                    bones.mixamorigRightArm.rotateZ(-liftAngle);
                }
            }
        }
    }
    renderer.render(scene, camera3D)
    requestAnimationFrame(renderTracker);
}

async function main() {
    try {
        await startCamera();
        await loadSpiderman();
        await initTrack();
        requestAnimationFrame(renderTracker);
    } catch (error) {
        console.log(error)
    }
}

main();