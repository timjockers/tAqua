const heroVideo = document.querySelector(".background-video");
const heroPoster = document.querySelector(".hero-poster");
const heroFade = document.querySelector(".hero-fade");
const videoToggle = document.querySelector(".video-toggle");
let playbackStarted = false;
let fallbackTimer;
let playbackBlocked = false;
let playRequestPending = false;

const updateHeroFade = () => {
    const fadeProgress = Math.min(window.scrollY / (window.innerHeight * 0.5), 1);
    heroFade.style.opacity = String(fadeProgress);
};

const PLAY_PAUSE_THRESHOLD = 5;

window.addEventListener("scroll", () => {
    updateHeroFade();

    if (window.scrollY > PLAY_PAUSE_THRESHOLD && !heroVideo.paused) {
        heroVideo.pause();
    }

    if (window.scrollY <= PLAY_PAUSE_THRESHOLD && heroVideo.paused && !playbackBlocked) {
        playHeroVideo();
    }

}, { passive: true });
window.addEventListener("resize", updateHeroFade);
updateHeroFade();

const updateVideoToggle = () => {
    if (!videoToggle) return;
    const isPaused = heroVideo.paused;
    const label = `${isPaused ? "Play" : "Pause"} background video`;
    videoToggle.setAttribute("aria-label", label);
    videoToggle.title = label;
    videoToggle.dataset.state = isPaused ? "paused" : "playing";
};

const showPoster = (blockPlayback = true) => {
    if (blockPlayback) playbackBlocked = true;
    playbackStarted = false;
    clearTimeout(fallbackTimer);
    heroVideo.hidden = true;
    heroPoster.hidden = false;
    updateVideoToggle();
};

const showVideo = () => {
    if (playbackBlocked || heroVideo.paused) return;
    playbackStarted = true;
    clearTimeout(fallbackTimer);
    heroVideo.hidden = false;
    heroPoster.hidden = true;
    updateVideoToggle();
};

const schedulePosterFallback = () => {
    clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(() => {
        if (!playbackStarted && heroVideo.paused) {
            showPoster();
        }
    }, 2000);
};

const playHeroVideo = async (userGesture = false) => {
    if (playbackBlocked && !userGesture) return;
    if (playRequestPending && !userGesture) return;

    if (userGesture) playbackBlocked = false;
    playRequestPending = true;
    heroVideo.hidden = false;
    schedulePosterFallback();

    try {
        await heroVideo.play();
    } catch (error) {
        showPoster();
        if (error?.name !== "NotAllowedError") {
            console.error("Could not start hero video playback.", error);
        }
    } finally {
        playRequestPending = false;
    }
};

videoToggle?.addEventListener("click", () => {
    if (heroVideo.paused) {
        playHeroVideo(true);
    } else {
        heroVideo.pause();
    }
});

heroVideo.addEventListener("play", updateVideoToggle);
heroVideo.addEventListener("pause", updateVideoToggle);
heroVideo.addEventListener("playing", showVideo);
heroVideo.addEventListener("error", () => showPoster());
updateVideoToggle();

schedulePosterFallback();
playHeroVideo();
