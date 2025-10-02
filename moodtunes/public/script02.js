window.onload = function () {
    // Initialize variables
    const playPauseBtn = document.getElementById("playPauseBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const progressBar = document.getElementById("progressBar");
    const currentTimeSpan = document.getElementById("currentTime");
    const durationTimeSpan = document.getElementById("durationTime");
    const songTitle = document.getElementById("songTitle");

    const audio = new Audio();
    const playlist = [
        { title: 'Soulmate', src: '../static/music/_Soulmate_320(PagalWorld.com.sb).mp3' },
        { title: 'Tu Hai Kahan', src: '../static/music/_Tu Hai Kahan_320(PagalWorld.com.sb).mp3' },
        { title: 'O Sajni Re', src: '../static/music/O Sajni Re_320(PagalWorld.com.sb).mp' }
    ];
    let currentTrack = 0;

    // Function to get a random track index
    function getRandomTrackIndex() {
        return Math.floor(Math.random() * playlist.length);
    }

    // Load a random track on page load
    currentTrack = getRandomTrackIndex();
    loadTrack(currentTrack);

    function loadTrack(trackIndex) {
        const track = playlist[trackIndex];
        audio.src = track.src;
        audio.load();
        songTitle.textContent = track.title;

        audio.addEventListener('loadedmetadata', () => {
            durationTimeSpan.textContent = formatTime(audio.duration);
        });

        audio.play(); // Play the audio when the track is loaded
    }

    playPauseBtn.addEventListener('click', () => {
        if (audio.paused) {
            audio.play();
            playPauseBtn.textContent = 'Pause';
        } else {
            audio.pause();
            playPauseBtn.textContent = 'Play';
        }
    });

    nextBtn.addEventListener('click', () => {
        currentTrack = (currentTrack + 1) % playlist.length;
        loadTrack(currentTrack);
        audio.play();
        playPauseBtn.textContent = 'Pause';
    });

    prevBtn.addEventListener('click', () => {
        currentTrack = (currentTrack - 1 + playlist.length) % playlist.length;
        loadTrack(currentTrack);
        audio.play();
        playPauseBtn.textContent = 'Pause';
    });

    audio.addEventListener('timeupdate', () => {
        progressBar.value = (audio.currentTime / audio.duration) * 100;
        currentTimeSpan.textContent = formatTime(audio.currentTime);
    });

    progressBar.addEventListener('input', () => {
        audio.currentTime = (progressBar.value / 100) * audio.duration;
    });

    function formatTime(seconds) {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min}:${sec < 10 ? '0' + sec : sec}`;
    }

    const songCards = document.querySelectorAll('.song-card');
    songCards.forEach(card => {
        card.addEventListener('click', () => {
            const songTitleFromCard = card.getAttribute('data-title');
            const trackIndex = playlist.findIndex(track => track.title === songTitleFromCard);

            if (trackIndex !== -1) {
                currentTrack = trackIndex;
                loadTrack(currentTrack);
                audio.play();
                playPauseBtn.textContent = 'Pause';
            }
        });
    });
};
