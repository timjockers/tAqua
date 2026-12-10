const heroVideo = document.querySelector(".background-video");
const heroPoster = document.querySelector(".hero-poster");
const videoToggle = document.querySelector(".video-toggle");
let playbackStarted = false;
let fallbackTimer;

const updateVideoToggle = () => {
    const isPaused = heroVideo.paused;
    const label = `${isPaused ? "Play" : "Pause"} background video`;
    videoToggle.setAttribute("aria-label", label);
    videoToggle.title = label;
    videoToggle.dataset.state = isPaused ? "paused" : "playing";
};

const showPoster = () => {
    heroVideo.hidden = true;
    heroPoster.hidden = false;
    updateVideoToggle();
};

const showVideo = () => {
    playbackStarted = true;
    clearTimeout(fallbackTimer);
    heroVideo.hidden = false;
    heroPoster.hidden = true;
    updateVideoToggle();
};

const schedulePosterFallback = () => {
    clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(() => {
        if (!playbackStarted) {
            showPoster();
        }
    }, 2000);
};

videoToggle.addEventListener("click", async () => {
    if (heroVideo.paused) {
        heroVideo.hidden = false;
        schedulePosterFallback();
        try {
            await heroVideo.play();
        } catch (error) {
            showPoster();
            console.error("Could not start hero video playback.", error);
        }
    } else {
        heroVideo.pause();
    }
});

heroVideo.addEventListener("play", updateVideoToggle);
heroVideo.addEventListener("pause", updateVideoToggle);
heroVideo.addEventListener("playing", showVideo);
heroVideo.addEventListener("error", showPoster);
updateVideoToggle();

schedulePosterFallback();
heroVideo.play().catch(showPoster);
