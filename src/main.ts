import {
  bootstrapCameraKit, //initializes Snap Camera Kit SDK
  CameraKitSession, //type for camera session (controls camera + lens)
  createMediaStreamSource, // converts webcam stream into CameraKit input
  Transform2D, // used for transformations (like mirroring front camera)
} from '@snap/camera-kit';


// Canvas where camera + lens output is rendered
const liveRenderTarget = document.getElementById('canvas') as HTMLCanvasElement;

//Button to switch camera
const flipCamera = document.getElementById('flip') as HTMLButtonElement;

// Container to show recorded video
const videoContainer = document.getElementById(
  'video-container'
) as HTMLElement;

// Video element to play recorded output
const videoTarget = document.getElementById('video') as HTMLVideoElement;


const startRecordingButton = document.getElementById(
  'recordBtn'
) as HTMLButtonElement;

const stopRecordingButton = document.getElementById(
  'stopBtn'
) as HTMLButtonElement;

const downloadButton = document.getElementById('downloadVideoBtn') as HTMLButtonElement;

// Used for recording/saving video

let mediaRecorder: MediaRecorder;
let downloadUrl: string;



let isBackFacing = true;
let mediaStream: MediaStream;

async function init() {

  //Authenticates Snap Camera Kit
  const cameraKit = await bootstrapCameraKit({
    apiToken: 'eyJhbGciOiJIUzI1NiIsImtpZCI6IkNhbnZhc1MyU0hNQUNQcm9kIiwidHlwIjoiSldUIn0.eyJhdWQiOiJjYW52YXMtY2FudmFzYXBpIiwiaXNzIjoiY2FudmFzLXMyc3Rva2VuIiwibmJmIjoxNzc2OTY4NDg2LCJzdWIiOiIwNTQ5N2RjNi1lOTk2LTQ0MDktOTk1Ny0yZGIxNGI0YzBjNWJ-UFJPRFVDVElPTn4wOTUxNjlmNi0zZmNmLTQxZDctYjAzYS1lZjA2ZjE1N2JjOGQifQ.HY2cNUWvIwoT2T4_g6N79yKhXC1r2svJImhtaJwGWdQ',
  });

  // Connects CameraKit to your <canvas> element and creates a session
  const session = await cameraKit.createSession({ liveRenderTarget });
  
  //Loads AR lens from Snap
  const lens = await cameraKit.lensRepository.loadLens(
    '111d45e7-8ed4-41c3-9ba3-942c5bfdecba',
    '592d19b3-8bd6-4f0b-be49-1afa00b5a0d4'
  );


  // Opens back camera
  const mediaStream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'environment', //  back camera
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  },
});

  // Converts webcam stream → CameraKit input
  const source = createMediaStreamSource(mediaStream);

  await session.setSource(source);
  await session.play();

  session.applyLens(lens);

  bindFlipCamera(session);
  bindRecorder();


}

function bindFlipCamera(session: CameraKitSession) {
  flipCamera.style.cursor = 'pointer';

  flipCamera.addEventListener('click', () => {
    updateCamera(session);
  });

  //updateCamera(session);
}

async function updateCamera(session: CameraKitSession) {
  isBackFacing = !isBackFacing;

  flipCamera.innerText = isBackFacing
    ? 'Switch to Front Camera'
    : 'Switch to Back Camera';

    // Stop existing webcam stream before opening new one
  if (mediaStream) {
    session.pause();
    mediaStream.getVideoTracks()[0].stop();
  }

 //  Switches between: back camera (facingMode: 'environment') and front camera (facingMode: 'user')
  mediaStream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: isBackFacing ? 'environment' : 'user',
      width: { ideal: 1920 },
    height: { ideal: 1080 },
      
    },
  });

  const source = createMediaStreamSource(mediaStream, {
    // NOTE: This is important for world facing experiences
    cameraType: isBackFacing ? 'environment' : 'user',
    
  });

  await session.setSource(source);

  if (!isBackFacing) {
    source.setTransform(Transform2D.MirrorX);
  }

  session.play();
}


function bindRecorder() {
  startRecordingButton.addEventListener('click', () => {

    console.log("Button Click");
    

    startRecordingButton.style.display = "none";
    stopRecordingButton.style.display = "block"
    
    downloadButton.disabled = true;
    videoContainer.style.display = 'none';

    // Records canvas at 30 FPS
    const mediaStream = liveRenderTarget.captureStream(30);

    mediaRecorder = new MediaRecorder(mediaStream);
    mediaRecorder.addEventListener('dataavailable', (event) => {
      if (!event.data.size) {
        console.warn('No recorded data available');
        return;
      }

      const blob = new Blob([event.data]);

      downloadUrl = window.URL.createObjectURL(blob);
      downloadButton.disabled = false;

      videoTarget.src = downloadUrl;
      videoContainer.style.display = 'block';
    });

    mediaRecorder.start();
  });

  stopRecordingButton.addEventListener('click', () => {
    startRecordingButton.style.display = "block";
    stopRecordingButton.style.display = "none"
   

    mediaRecorder?.stop();
  });

  downloadButton.addEventListener('click', () => {
    const link = document.createElement('a');

    link.setAttribute('style', 'display: none');
    link.href = downloadUrl;
    link.download = 'camera-kit-web-recording.webm';
    link.click();
    link.remove();
  });
}


init();