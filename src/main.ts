import {
  bootstrapCameraKit,
  CameraKitSession,
  createMediaStreamSource,
  Transform2D,
} from '@snap/camera-kit';

const liveRenderTarget = document.getElementById('canvas') as HTMLCanvasElement;
const flipCamera = document.getElementById('flip') as HTMLButtonElement;

const videoContainer = document.getElementById(
  'video-container'
) as HTMLElement;
const videoTarget = document.getElementById('video') as HTMLVideoElement;
const startRecordingButton = document.getElementById(
  'recordBtn'
) as HTMLButtonElement;
const stopRecordingButton = document.getElementById(
  'stopBtn'
) as HTMLButtonElement;
const downloadButton = document.getElementById('downloadVideoBtn') as HTMLButtonElement;

let mediaRecorder: MediaRecorder;
let downloadUrl: string;



let isBackFacing = true;
let mediaStream: MediaStream;

async function init() {
  const cameraKit = await bootstrapCameraKit({
    apiToken: 'eyJhbGciOiJIUzI1NiIsImtpZCI6IkNhbnZhc1MyU0hNQUNQcm9kIiwidHlwIjoiSldUIn0.eyJhdWQiOiJjYW52YXMtY2FudmFzYXBpIiwiaXNzIjoiY2FudmFzLXMyc3Rva2VuIiwibmJmIjoxNzc2OTY4NDg2LCJzdWIiOiIwNTQ5N2RjNi1lOTk2LTQ0MDktOTk1Ny0yZGIxNGI0YzBjNWJ-U1RBR0lOR35lOGZhODY4Zi01OWI2LTQ1YzktODcyNS1iNTdjZjA3MmE3MWMifQ.cejPJH1SYbqf83Mo4cLnul-Cn1bIV7pfkrDbFrnOyx4',
  });

  const session = await cameraKit.createSession({ liveRenderTarget });
  const lens = await cameraKit.lensRepository.loadLens(
    '111d45e7-8ed4-41c3-9ba3-942c5bfdecba',
    '592d19b3-8bd6-4f0b-be49-1afa00b5a0d4'
  );


  
  const mediaStream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'environment', //  back camera
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  },
});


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
    //updateCamera(session);
  });

  //updateCamera(session);
}

async function updateCamera(session: CameraKitSession) {
  isBackFacing = !isBackFacing;

  flipCamera.innerText = isBackFacing
    ? 'Switch to Front Camera'
    : 'Switch to Back Camera';

  if (mediaStream) {
    session.pause();
    mediaStream.getVideoTracks()[0].stop();
  }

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