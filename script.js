let player = null;
let pendingVideoId = null;
let apiReady = false;
let progressTimer = null;

function onYouTubeIframeAPIReady() {
  apiReady = true;
  if (pendingVideoId) createOrLoadPlayer(pendingVideoId);
}

// check if video is embeddable
async function isEmbeddable(videoId) {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    );
    return res.ok;
  } catch {
    return false;
  }
}

// extract video id
function extractVideoId(url) {
  const matches = [
    /youtu\.be\/([^?&]+)/,
    /[?&]v=([^&]+)/,
    /embed\/([^?&]+)/,
  ];
  for (const m of matches) {
    const match = url.match(m);
    if (match) return match[1];
  }
  return null;
}

function createOrLoadPlayer(videoId) {
  if (!apiReady) {
    pendingVideoId = videoId;
    return;
  }
  if (player) return player.loadVideoById(videoId);

  player = new YT.Player("player", {
    videoId,
    playerVars: { controls: 0 },
    events: { onReady: onPlayerReady, onStateChange: onPlayerStateChange },
  });
}

function onPlayerReady() {
  const iframe = player.getIframe();
  iframe.style.width = "100%";
  iframe.style.height = "100%";
}

function onPlayerStateChange(e) {
  if (e.data === YT.PlayerState.PLAYING) startProgressUpdater();
  else stopProgressUpdater();
}

function startProgressUpdater() {
  stopProgressUpdater();
  progressTimer = setInterval(updateProgressUI, 300);
}

function stopProgressUpdater() {
  clearInterval(progressTimer);
}

function updateProgressUI() {
  if (!player) return;
  const c = player.getCurrentTime();
  const d = player.getDuration();
  document.getElementById("current-time").textContent = fmt(c);
  document.getElementById("total-duration").textContent = fmt(d);
  document.getElementById("seek-bar").value = (c / d) * 100 || 0;
}

function fmt(s) {
  s = Math.floor(s);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// FORM handler — FIXED to check embeddable video
document.getElementById("video-form").onsubmit = async e => {
  e.preventDefault();
  const url = document.getElementById("video-url").value.trim();
  const videoId = extractVideoId(url);

  if (!videoId) return alert("Invalid YouTube URL");

  const embeddable = await isEmbeddable(videoId);
  if (!embeddable) {
    alert("This video cannot be played here (blocked by YouTube). Try another one.");
    return;
  }

  createOrLoadPlayer(videoId);
};

document.getElementById("play-btn").onclick = () => player?.playVideo();
document.getElementById("pause-btn").onclick = () => player?.pauseVideo();
document.getElementById("back-10-btn").onclick = () => player?.seekTo(player.getCurrentTime() - 10, true);
document.getElementById("forward-10-btn").onclick = () => player?.seekTo(player.getCurrentTime() + 10, true);
document.getElementById("speed-select").onchange = e => player?.setPlaybackRate(parseFloat(e.target.value));
document.getElementById("volume-slider").oninput = e => player?.setVolume(parseInt(e.target.value));
document.getElementById("seek-bar").oninput = e => player?.seekTo((parseFloat(e.target.value) / 100) * player.getDuration(), true);

document.getElementById("theme-toggle").onclick = () => {
  document.body.classList.toggle("dark");
  themeToggle.textContent = document.body.classList.contains("dark")
    ? "☀ Light Mode"
    : "🌙 Dark Mode";
};
