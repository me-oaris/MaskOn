const video = document.getElementById("webcam");
const canvas = document.getElementById("output");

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

    canvas.width = video.width;
    canvas.height = video.height;
}

startCamera()