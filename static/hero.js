const heroVideo = document.querySelector(".background-video");
const videoToggle = document.querySelector(".video-toggle");

const updateVideoToggle = () => {
    const isPaused = heroVideo.paused;
    const label = `${isPaused ? "Play" : "Pause"} background video`;
    videoToggle.setAttribute("aria-label", label);
    videoToggle.title = label;
    videoToggle.dataset.state = isPaused ? "paused" : "playing";
};

videoToggle.addEventListener("click", () => {
    if (heroVideo.paused) {
        heroVideo.play().catch((error) => {
            console.error("Could not start hero video playback.", error);
        });
    } else {
        heroVideo.pause();
    }
});

heroVideo.addEventListener("play", updateVideoToggle);
heroVideo.addEventListener("pause", updateVideoToggle);
updateVideoToggle();