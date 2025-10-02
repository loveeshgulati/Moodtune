// ===== ENHANCED CAMERA AND EMOTION DETECTION =====
const cameraButton = document.getElementById('cameraButton');
const cameraModal = document.getElementById('cameraModal');
const cameraVideo = document.getElementById('camera-video');
const closeCameraButton = document.getElementById('closeCamera');
const captureFrameButton = document.getElementById('captureFrame');
const emotionResult = document.getElementById('emotionResult');

let mediaStream = null;
let isDetecting = false;

// Show loading state
function showLoading(element, text = 'Loading...') {
    element.innerHTML = `<div class="loading-spinner"></div><p>${text}</p>`;
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    const container = document.getElementById('toastContainer');
    container.appendChild(toast);
    
    // Fade in
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove after 5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => container.removeChild(toast), 300);
    }, 5000);
}

// Open camera modal
cameraButton?.addEventListener('click', async () => {
    try {
        cameraModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        showLoading(emotionResult, 'Accessing camera...');
        
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 1280 }, 
                height: { ideal: 720 },
                facingMode: 'user'
            } 
        });
        
        cameraVideo.srcObject = mediaStream;
        await cameraVideo.play();
        
        emotionResult.innerHTML = '<p>Position your face in the frame and click "Detect Mood"</p>';
        
    } catch (error) {
        console.error('Camera access error:', error);
        showToast('Unable to access camera. Please check permissions.', 'error');
        emotionResult.innerHTML = `<p style="color: var(--warning-color);">Camera Error: ${error.message}</p>`;
    }
});

// Close camera modal
function closeCameraModal() {
    cameraModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    
    if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
        mediaStream = null;
    }
    
    emotionResult.innerHTML = '<p>Camera closed</p>';
}

closeCameraButton?.addEventListener('click', closeCameraModal);

// Close modal when clicking outside
cameraModal?.addEventListener('click', (e) => {
    if (e.target === cameraModal) {
        closeCameraModal();
    }
});

// Capture frame and detect emotion
captureFrameButton?.addEventListener('click', async () => {
    if (isDetecting) return;
    
    try {
        isDetecting = true;
        captureFrameButton.disabled = true;
        captureFrameButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Detecting...</span>';
        
        showLoading(emotionResult, 'Analyzing your mood...');
        
        // Validate video stream
        if (!cameraVideo.srcObject || cameraVideo.readyState < 2) {
            throw new Error('Camera not ready. Please ensure camera is working and try again.');
        }
        
        // Create canvas to capture frame with validation
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) {
            throw new Error('Canvas not supported in this browser.');
        }
        
        // Set canvas dimensions based on video
        canvas.width = cameraVideo.videoWidth || 640;
        canvas.height = cameraVideo.videoHeight || 480;
        
        if (canvas.width === 0 || canvas.height === 0) {
            throw new Error('Invalid video dimensions. Please restart camera.');
        }
        
        context.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 with compression
        const imageData = canvas.toDataURL('image/jpeg', 0.7);
        
        if (!imageData || imageData.length < 100) {
            throw new Error('Failed to capture image from camera.');
        }
        
        // Show progress
        emotionResult.innerHTML = `
            <div class="detection-progress">
                <i class="fas fa-robot" style="color: var(--primary-color); font-size: 2rem; animation: pulse 1.5s infinite;"></i>
                <h3>AI is analyzing your expression...</h3>
                <div class="progress-bar" style="width: 100%; height: 4px; background: rgba(255,255,255,0.1); border-radius: 2px; margin-top: 1rem; overflow: hidden;">
                    <div class="progress-fill" style="height: 100%; background: var(--gradient-primary); width: 0%; animation: progressAnimation 3s ease-in-out;"></div>
                </div>
            </div>
        `;
        
        // Add progress animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes progressAnimation {
                0% { width: 0%; }
                30% { width: 40%; }
                60% { width: 70%; }
                 100% { width: 90%; }
            }
        `;
        document.head.appendChild(style);
        
        // Send to backend with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
        
        const response = await fetch('/detect-emotion', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: imageData }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error (${response.status}): ${errorText || 'Unknown error'}`);
        }
        
        const result = await response.json();
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        if (!result.emotion) {
            throw new Error('No emotion detected in response.');
        }
        
        const emotion = result.emotion;
        const confidence = result.confidence || 0.85; // Default confidence if not provided
        
        emotionResult.innerHTML = `
            <div class="emotion-success">
                <i class="fas fa-${getEmotionIcon(emotion)}" style="color: var(--success-color); font-size: 2.5rem; margin-bottom: 1rem;"></i>
                <h3 style="margin-bottom: 0.5rem;">Detected Emotion: ${emotion}</h3>
                <div class="confidence-bar" style="background: rgba(255,255,255,0.1); border-radius: 10px; height: 8px; width: 200px; margin: 0.5rem auto; overflow: hidden;">
                    <div style="background: var(--gradient-success); height: 100%; width: ${Math.round(confidence * 100)}%; border-radius: 10px; transition: width 0.5s ease;"></div>
                </div>
                <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1rem;">${Math.round(confidence * 100)}% confidence</p>
                <p style="color: var(--primary-color); font-weight: 600;">Redirecting to your personalized playlist...</p>
            </div>
        `;
        
        // Complete progress bar
        const progressFill = document.querySelector('.progress-fill');
        if (progressFill) {
            progressFill.style.width = '100%';
        }
        
        showToast(`Mood detected: ${emotion} (${Math.round(confidence * 100)}% confidence)`, 'success');
        
        // Close camera and redirect after delay
        setTimeout(() => {
            closeCameraModal();
            
            // Redirect based on emotion with better mapping
            const redirectMap = {
                'Happy': './happy.html',
                'Joy': './happy.html',
                'Love': './love.html',
                'Romantic': './love.html',
                'Sad': './sad.html',
                'Sadness': './sad.html',
                'Neutral': './neutral.html',
                'Calm': './neutral.html',
                'Angry': './angry.html',
                'Anger': './angry.html',
                'Fear': './sad.html',
                'Surprise': './happy.html',
                'Surprised': './happy.html',
                'Disgust': './neutral.html'
            };
            
            const redirectUrl = redirectMap[emotion] || './neutral.html';
            
            // Show redirect message
            showToast(`Taking you to ${emotion.toLowerCase()} music...`, 'info');
            
            setTimeout(() => {
                window.location.href = redirectUrl;
            }, 1000);
            
        }, 2500);
        
    } catch (error) {
        console.error('Emotion detection error:', error);
        
        let errorMessage = error.message;
        if (error.name === 'AbortError') {
            errorMessage = 'Detection timed out. Please try again with better lighting.';
        } else if (error.message.includes('fetch')) {
            errorMessage = 'Connection failed. Please check your internet connection.';
        }
        
        showToast(`Detection failed: ${errorMessage}`, 'error');
        emotionResult.innerHTML = `
            <div class="emotion-error">
                <i class="fas fa-exclamation-triangle" style="color: var(--warning-color); font-size: 2rem; margin-bottom: 1rem;"></i>
                <h3 style="color: var(--warning-color); margin-bottom: 0.5rem;">Detection Failed</h3>
                <p style="margin-bottom: 1rem; color: var(--text-secondary);">${errorMessage}</p>
                <button class="retry-btn" onclick="document.getElementById('captureFrame').click()" style="background: var(--gradient-primary); color: white; border: none; padding: 0.5rem 1rem; border-radius: 0.5rem; cursor: pointer; font-weight: 600;">
                    <i class="fas fa-redo"></i> Try Again
                </button>
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1);">
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Tips for better detection:</p>
                    <ul style="font-size: 0.8rem; color: var(--text-muted); text-align: left; margin-top: 0.5rem;">
                        <li>Ensure good lighting on your face</li>
                        <li>Look directly at the camera</li>
                        <li>Remove sunglasses or face coverings</li>
                        <li>Stay still during detection</li>
                    </ul>
                </div>
            </div>
        `;
    } finally {
        isDetecting = false;
        captureFrameButton.disabled = false;
        captureFrameButton.innerHTML = '<i class="fas fa-camera"></i> <span>Detect Mood</span>';
    }
});

// Helper function to get appropriate icon for emotions
function getEmotionIcon(emotion) {
    const iconMap = {
        'Happy': 'smile',
        'Joy': 'laugh',
        'Love': 'heart',
        'Romantic': 'heart',
        'Sad': 'frown',
        'Sadness': 'sad-tear',
        'Neutral': 'meh',
        'Calm': 'leaf',
        'Angry': 'angry',
        'Anger': 'angry',
        'Fear': 'surprise',
        'Surprise': 'surprise',
        'Surprised': 'surprise',
        'Disgust': 'meh-rolling-eyes'
    };
    return iconMap[emotion] || 'smile';
}

// ===== ENHANCED MUSIC PLAYER =====
class MusicPlayer {
    constructor() {
        this.audio = new Audio();
        this.playlist = [
            { title: 'Soulmate', artist: 'Artist', src: './music/_Soulmate_320(PagalWorld.com.sb).mp3', cover: 'https://via.placeholder.com/60x60/8338ec/fff?text=♪' },
            { title: 'Tu Hai Kahan', artist: 'Artist', src: './music/_Tu Hai Kahan_320(PagalWorld.com.sb).mp3', cover: 'https://via.placeholder.com/60x60/ff006e/fff?text=♪' },
            { title: 'O Sajni Re', artist: 'Artist', src: './music/O Sajni Re_320(PagalWorld.com.sb).mp3', cover: 'https://via.placeholder.com/60x60/00d4ff/fff?text=♪' },
            { title: '295', artist: 'Sidhu Moose Wala', src: 'https://www.dropbox.com/scl/fi/vbrkuy1v07t6d396ylxdk/295.mp3?rlkey=vyivjsyxl6rqgnmkf3yzha2bw&st=m19lvn9j&raw=1', cover: 'https://via.placeholder.com/60x60/06ffa5/fff?text=♪' },
            { title: 'Born To Shine', artist: 'Diljit Dosanjh', src: 'https://www.dropbox.com/scl/fi/wuzp0mi5u4crez3fddbvk/Born-To-Shine.mp3?rlkey=t5u6y9byeht5bj4wksut2txxt&st=h9ltwacd&raw=1', cover: 'https://via.placeholder.com/60x60/ffbe0b/fff?text=♪' },
            { title: 'Ilahi', artist: 'Arijit Singh', src: 'https://www.dropbox.com/scl/fi/0j1gx8plckr0qyjcdr062/Ilahi-Yeh-Jawaani-Hai-Deewani-128-Kbps.mp3?rlkey=ym0tmzm9zg5cejda3ruact814&st=q33f335g&raw=1', cover: 'https://via.placeholder.com/60x60/8338ec/fff?text=♪' },
            { title: 'Gypsy', artist: 'GD Kaur', src: 'https://www.dropbox.com/scl/fi/3np42o7y8mhbfqgyu594l/Gypsy-Gd-Kaur-128-Kbps.mp3?rlkey=vgwfizs6psx7cjupy0m9f0ldh&st=h6vceqif&raw=1', cover: 'https://via.placeholder.com/60x60/ff006e/fff?text=♪' }
        ];
        
        this.currentTrack = 0;
        this.isShuffled = false;
        this.isRepeating = false;
        this.volume = 0.7;
        
        this.initializeElements();
        this.setupEventListeners();
        this.loadTrack(0);
    }
    
    initializeElements() {
        // Player controls
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.shuffleBtn = document.getElementById('shuffleBtn');
        this.repeatBtn = document.getElementById('repeatBtn');
        
        // Progress and time
        this.progressBar = document.getElementById('progressBar');
        this.currentTimeSpan = document.getElementById('currentTime');
        this.durationTimeSpan = document.getElementById('durationTime');
        
        // Track info
        this.songTitle = document.getElementById('songTitle');
        this.artistName = document.getElementById('artistName');
        this.albumArt = document.getElementById('currentAlbumArt');
        
        // Volume controls
        this.volumeBtn = document.getElementById('volumeBtn');
        this.volumeBar = document.getElementById('volumeBar');
        
        // Other controls
        this.favoriteBtn = document.getElementById('favoriteBtn');
        
        // Set initial volume
        this.audio.volume = this.volume;
        if (this.volumeBar) this.volumeBar.value = this.volume * 100;
    }
    
    setupEventListeners() {
        // Audio events
        this.audio.addEventListener('loadedmetadata', () => {
            if (this.durationTimeSpan) {
                this.durationTimeSpan.textContent = this.formatTime(this.audio.duration);
            }
        });
        
        this.audio.addEventListener('timeupdate', () => {
            if (this.audio.duration) {
                const progress = (this.audio.currentTime / this.audio.duration) * 100;
                if (this.progressBar) this.progressBar.value = progress;
                if (this.currentTimeSpan) {
                    this.currentTimeSpan.textContent = this.formatTime(this.audio.currentTime);
                }
            }
        });
        
        this.audio.addEventListener('ended', () => {
            if (this.isRepeating) {
                this.audio.currentTime = 0;
                this.audio.play();
            } else {
                this.nextTrack();
            }
        });
        
        // Control buttons
        this.playPauseBtn?.addEventListener('click', () => this.togglePlayPause());
        this.prevBtn?.addEventListener('click', () => this.prevTrack());
        this.nextBtn?.addEventListener('click', () => this.nextTrack());
        this.shuffleBtn?.addEventListener('click', () => this.toggleShuffle());
        this.repeatBtn?.addEventListener('click', () => this.toggleRepeat());
        
        // Progress bar
        this.progressBar?.addEventListener('input', () => {
            const time = (this.progressBar.value / 100) * this.audio.duration;
            this.audio.currentTime = time;
        });
        
        // Volume controls
        this.volumeBtn?.addEventListener('click', () => this.toggleMute());
        this.volumeBar?.addEventListener('input', () => {
            this.volume = this.volumeBar.value / 100;
            this.audio.volume = this.volume;
            this.updateVolumeIcon();
        });
        
        // Favorite button
        this.favoriteBtn?.addEventListener('click', () => this.toggleFavorite());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            
            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
                case 'ArrowLeft':
                    this.prevTrack();
                    break;
                case 'ArrowRight':
                    this.nextTrack();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.adjustVolume(0.1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.adjustVolume(-0.1);
                    break;
            }
        });
    }
    
    loadTrack(index) {
        if (index < 0 || index >= this.playlist.length) return;
        
        const track = this.playlist[index];
        this.currentTrack = index;
        
        this.audio.src = track.src;
        this.audio.load();
        
        // Update UI
        if (this.songTitle) this.songTitle.textContent = track.title;
        if (this.artistName) this.artistName.textContent = track.artist;
        if (this.albumArt) this.albumArt.src = track.cover;
        
        // Update progress
        if (this.progressBar) this.progressBar.value = 0;
        if (this.currentTimeSpan) this.currentTimeSpan.textContent = '0:00';
        
        // Show loading state
        if (this.playPauseBtn) {
            const icon = this.playPauseBtn.querySelector('i');
            if (icon) icon.className = 'fas fa-spinner fa-spin';
        }
        
        // When metadata loads, update duration
        this.audio.addEventListener('loadedmetadata', () => {
            if (this.playPauseBtn) {
                const icon = this.playPauseBtn.querySelector('i');
                if (icon) icon.className = 'fas fa-play';
            }
        }, { once: true });
    }
    
    togglePlayPause() {
        if (this.audio.paused) {
            this.play();
        } else {
            this.pause();
        }
    }
    
    play() {
        this.audio.play().then(() => {
            if (this.playPauseBtn) {
                const icon = this.playPauseBtn.querySelector('i');
                if (icon) icon.className = 'fas fa-pause';
            }
            showToast(`Now playing: ${this.playlist[this.currentTrack].title}`, 'info');
        }).catch(error => {
            console.error('Playback failed:', error);
            showToast('Failed to play audio', 'error');
        });
    }
    
    pause() {
        this.audio.pause();
        if (this.playPauseBtn) {
            const icon = this.playPauseBtn.querySelector('i');
            if (icon) icon.className = 'fas fa-play';
        }
    }
    
    nextTrack() {
        let nextIndex;
        if (this.isShuffled) {
            nextIndex = Math.floor(Math.random() * this.playlist.length);
        } else {
            nextIndex = (this.currentTrack + 1) % this.playlist.length;
        }
        
        this.loadTrack(nextIndex);
        if (!this.audio.paused) {
            setTimeout(() => this.play(), 100);
        }
    }
    
    prevTrack() {
        let prevIndex;
        if (this.audio.currentTime > 3) {
            // If more than 3 seconds played, restart current track
            this.audio.currentTime = 0;
            return;
        }
        
        if (this.isShuffled) {
            prevIndex = Math.floor(Math.random() * this.playlist.length);
        } else {
            prevIndex = (this.currentTrack - 1 + this.playlist.length) % this.playlist.length;
        }
        
        this.loadTrack(prevIndex);
        if (!this.audio.paused) {
            setTimeout(() => this.play(), 100);
        }
    }
    
    toggleShuffle() {
        this.isShuffled = !this.isShuffled;
        if (this.shuffleBtn) {
            this.shuffleBtn.classList.toggle('active', this.isShuffled);
        }
        showToast(`Shuffle ${this.isShuffled ? 'enabled' : 'disabled'}`, 'info');
    }
    
    toggleRepeat() {
        this.isRepeating = !this.isRepeating;
        if (this.repeatBtn) {
            this.repeatBtn.classList.toggle('active', this.isRepeating);
        }
        showToast(`Repeat ${this.isRepeating ? 'enabled' : 'disabled'}`, 'info');
    }
    
    toggleMute() {
        if (this.audio.volume === 0) {
            this.audio.volume = this.volume;
            if (this.volumeBar) this.volumeBar.value = this.volume * 100;
        } else {
            this.audio.volume = 0;
            if (this.volumeBar) this.volumeBar.value = 0;
        }
        this.updateVolumeIcon();
    }
    
    adjustVolume(delta) {
        this.volume = Math.max(0, Math.min(1, this.volume + delta));
        this.audio.volume = this.volume;
        if (this.volumeBar) this.volumeBar.value = this.volume * 100;
        this.updateVolumeIcon();
    }
    
    updateVolumeIcon() {
        if (!this.volumeBtn) return;
        
        const icon = this.volumeBtn.querySelector('i');
        if (!icon) return;
        
        if (this.audio.volume === 0) {
            icon.className = 'fas fa-volume-mute';
        } else if (this.audio.volume < 0.5) {
            icon.className = 'fas fa-volume-down';
        } else {
            icon.className = 'fas fa-volume-up';
        }
    }
    
    toggleFavorite() {
        // Toggle favorite status (could be saved to localStorage)
        const icon = this.favoriteBtn?.querySelector('i');
        if (icon) {
            if (icon.classList.contains('far')) {
                icon.className = 'fas fa-heart';
                showToast('Added to favorites', 'success');
            } else {
                icon.className = 'far fa-heart';
                showToast('Removed from favorites', 'info');
            }
        }
    }
    
    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return `${min}:${sec < 10 ? '0' + sec : sec}`;
    }
}

// ===== PLAYLIST INTERACTIONS =====
function addPlaylistInteractions() {
    // Add click handlers to playlist cards
    document.querySelectorAll('.play-btn, .track-play-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Start playing music
            if (window.musicPlayer) {
                window.musicPlayer.play();
            }
            
            showToast('Starting playlist...', 'success');
        });
    });
    
    // Add hover effects
    document.querySelectorAll('.playlist-card, .track-card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-6px)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
        });
    });
}

// ===== SEARCH FUNCTIONALITY =====
function setupSearchFunctionality() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    
    if (!searchInput || !searchResults) return;
    
    let searchTimeout;
    const searchData = [
        { title: 'Soulmate', artist: 'Artist', type: 'song' },
        { title: 'Tu Hai Kahan', artist: 'Artist', type: 'song' },
        { title: 'O Sajni Re', artist: 'Artist', type: 'song' },
        { title: '295', artist: 'Sidhu Moose Wala', type: 'song' },
        { title: 'Born To Shine', artist: 'Diljit Dosanjh', type: 'song' },
        { title: 'Ilahi', artist: 'Arijit Singh', type: 'song' },
        { title: 'Gypsy', artist: 'GD Kaur', type: 'song' },
        { title: 'Happy Vibes', artist: 'Various Artists', type: 'playlist' },
        { title: 'Love Songs', artist: 'Various Artists', type: 'playlist' },
        { title: 'Chill Out', artist: 'Various Artists', type: 'playlist' }
    ];
    
    function performSearch(query) {
        if (query.length < 2) {
            searchResults.style.display = 'none';
            return;
        }
        
        const filteredResults = searchData.filter(item => 
            item.title.toLowerCase().includes(query.toLowerCase()) ||
            item.artist.toLowerCase().includes(query.toLowerCase())
        );
        
        displaySearchResults(filteredResults.slice(0, 5));
    }
    
    function displaySearchResults(results) {
        if (results.length === 0) {
            searchResults.innerHTML = '<div class="search-result-item">No results found</div>';
        } else {
            searchResults.innerHTML = results.map(item => `
                <div class="search-result-item" data-title="${item.title}" data-artist="${item.artist}">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="fas fa-${item.type === 'song' ? 'music' : 'list'}"></i>
                        <div>
                            <div style="font-weight: 600;">${item.title}</div>
                            <div style="font-size: 0.8rem; color: var(--text-muted);">${item.artist}</div>
                        </div>
                    </div>
                </div>
            `).join('');
        }
        searchResults.style.display = 'block';
        
        // Add click handlers
        searchResults.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', () => {
                const title = item.dataset.title;
                const artist = item.dataset.artist;
                
                if (title && artist) {
                    // Try to play the song
                    playSearchResult(title, artist);
                    searchInput.value = `${title} - ${artist}`;
                    searchResults.style.display = 'none';
                }
            });
        });
    }
    
    function playSearchResult(title, artist) {
        if (window.musicPlayer) {
            // Find matching track in playlist
            const trackIndex = window.musicPlayer.playlist.findIndex(
                track => track.title === title || track.artist === artist
            );
            
            if (trackIndex !== -1) {
                window.musicPlayer.loadTrack(trackIndex);
                window.musicPlayer.play();
                showToast(`Now playing: ${title}`, 'success');
            } else {
                showToast(`"${title}" not found in current playlist`, 'warning');
            }
        }
    }
    
    // Event listeners
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            performSearch(e.target.value.trim());
        }, 300);
    });
    
    searchInput.addEventListener('focus', () => {
        if (searchInput.value.length >= 2) {
            performSearch(searchInput.value.trim());
        }
    });
    
    // Hide results when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
            searchResults.style.display = 'none';
        }
    });
    
    // Keyboard navigation for search results
    let selectedIndex = -1;
    
    searchInput.addEventListener('keydown', (e) => {
        const items = searchResults.querySelectorAll('.search-result-item');
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, -1);
            updateSelection(items);
        } else if (e.key === 'Enter' && selectedIndex >= 0) {
            e.preventDefault();
            items[selectedIndex].click();
        } else if (e.key === 'Escape') {
            searchResults.style.display = 'none';
            selectedIndex = -1;
        }
    });
    
    function updateSelection(items) {
        items.forEach((item, index) => {
            if (index === selectedIndex) {
                item.style.background = 'var(--hover-bg)';
            } else {
                item.style.background = 'transparent';
            }
        });
    }
}

// ===== ENHANCED ERROR HANDLING =====
function setupGlobalErrorHandling() {
    // Catch unhandled errors
    window.addEventListener('error', (event) => {
        console.error('Global error:', event.error);
        showToast('An unexpected error occurred', 'error');
    });
    
    // Catch unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
        console.error('Unhandled promise rejection:', event.reason);
        showToast('A connection error occurred', 'error');
        event.preventDefault();
    });
}

// ===== AUTHENTICATION STATE MANAGEMENT =====
function setupAuthStateManagement() {
    const authButton = document.getElementById('authButton');
    if (!authButton) return;
    
    // Check if user is logged in (you can enhance this with actual auth check)
    const token = document.cookie.split(';').find(cookie => cookie.trim().startsWith('token='));
    
    if (token) {
        authButton.innerHTML = '<i class="fas fa-user-check"></i><span>Account</span>';
        authButton.onclick = () => showUserMenu();
    } else {
        authButton.innerHTML = '<i class="fas fa-user"></i><span>Login</span>';
        authButton.onclick = () => window.location.href = 'login.html';
    }
}

function showUserMenu() {
    // Create a simple dropdown menu for logged-in users
    const menu = document.createElement('div');
    menu.className = 'user-menu';
    menu.style.cssText = `
        position: absolute;
        top: 100%;
        right: 0;
        background: var(--card-bg);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: var(--radius-lg);
        padding: var(--spacing-sm);
        min-width: 150px;
        box-shadow: var(--shadow-lg);
        z-index: 1000;
    `;
    
    menu.innerHTML = `
        <a href="#" class="menu-item" style="display: block; padding: 0.5rem; text-decoration: none; color: var(--text-primary); border-radius: 0.375rem; transition: background 0.2s;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'">
            <i class="fas fa-user"></i> Profile
        </a>
        <a href="#" class="menu-item" style="display: block; padding: 0.5rem; text-decoration: none; color: var(--text-primary); border-radius: 0.375rem; transition: background 0.2s;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'">
            <i class="fas fa-heart"></i> Favorites
        </a>
        <a href="#" class="menu-item" style="display: block; padding: 0.5rem; text-decoration: none; color: var(--text-primary); border-radius: 0.375rem; transition: background 0.2s;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'" onclick="logout()">
            <i class="fas fa-sign-out-alt"></i> Logout
        </a>
    `;
    
    const authButton = document.getElementById('authButton');
    authButton.style.position = 'relative';
    authButton.appendChild(menu);
    
    // Remove menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', (e) => {
            if (!authButton.contains(e.target)) {
                if (menu.parentNode) {
                    menu.parentNode.removeChild(menu);
                }
            }
        }, { once: true });
    }, 100);
}

function logout() {
    // Clear the token cookie
    document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    showToast('Logged out successfully', 'success');
    setTimeout(() => {
        window.location.href = '/login.html';
    }, 1500);
}

// ===== APPLICATION INITIALIZATION =====
window.addEventListener('DOMContentLoaded', () => {
    // Setup global error handling
    setupGlobalErrorHandling();
    
    // Initialize music player with error handling
    try {
        window.musicPlayer = new MusicPlayer();
    } catch (error) {
        console.error('Failed to initialize music player:', error);
        showToast('Music player failed to load', 'error');
    }
    
    // Setup search functionality
    setupSearchFunctionality();
    
    // Setup authentication state
    setupAuthStateManagement();
    
    // Add playlist interactions
    addPlaylistInteractions();
    
    // Add loading animation with error handling
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 1500);
    }
    
    // Add fade-in animation to content with error handling
    try {
        document.querySelectorAll('.playlist-card, .track-card, .mood-mix-card').forEach((card, index) => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 100);
        });
    } catch (error) {
        console.error('Animation error:', error);
    }
    
    console.log('✨ MoodTunes Enhanced Interface Loaded Successfully!');
});
