// ===== HAPPY MOOD PAGE SCRIPT =====

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎵 Happy Mood Page Loaded!');
    
    // Initialize page functionality
    initializeHappyPage();
    setupSongInteractions();
    setupViewToggle();
    setupPageAnimations();
});

// ===== PAGE INITIALIZATION =====
function initializeHappyPage() {
    // Show welcome message
    showToast('Welcome to Happy Vibes! 🎵', 'success');
    
    // Setup authentication state
    if (typeof setupAuthStateManagement === 'function') {
        setupAuthStateManagement();
    }
}

// ===== SONG INTERACTIONS =====
function setupSongInteractions() {
    // Add click handlers to song cards
    const songCards = document.querySelectorAll('.song-card');
    
    songCards.forEach((card, index) => {
        const playBtn = card.querySelector('.play-btn');
        const title = card.dataset.title;
        const artist = card.dataset.artist;
        
        // Add click handler to play button
        if (playBtn) {
            playBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                playSong(index, title, artist);
            });
        }
        
        // Add click handler to entire card
        card.addEventListener('click', () => {
            playSong(index, title, artist);
        });
        
        // Add menu button functionality
        const menuBtn = card.querySelector('.song-menu-btn');
        if (menuBtn) {
            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                showSongMenu(card, title, artist);
            });
        }
    });
    
    // Play All button
    const playAllBtn = document.getElementById('playAllBtn');
    if (playAllBtn) {
        playAllBtn.addEventListener('click', () => {
            playAllSongs();
        });
    }
}

function playSong(index, title, artist) {
    if (window.musicPlayer) {
        // Use the global music player if available
        window.musicPlayer.loadTrack(index);
        window.musicPlayer.play();
        showToast(`Now playing: ${title}`, 'success');
        updateNowPlayingCard(index);
    } else {
        // Fallback to local player
        showToast(`Playing: ${title}`, 'success');
        updateNowPlayingCard(index);
    }
}

function playAllSongs() {
    if (window.musicPlayer) {
        window.musicPlayer.loadTrack(0);
        window.musicPlayer.play();
        showToast('Playing all happy songs! 🎶', 'success');
        updateNowPlayingCard(0);
    } else {
        showToast('Playing all happy songs! 🎶', 'success');
    }
}

function showSongMenu(card, title, artist) {
    // Create context menu
    const menu = document.createElement('div');
    menu.className = 'song-context-menu';
    menu.style.cssText = `
        position: fixed;
        background: var(--card-bg);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: var(--radius-lg);
        padding: var(--spacing-sm);
        min-width: 160px;
        box-shadow: var(--shadow-lg);
        z-index: 1000;
        backdrop-filter: blur(20px);
    `;
    
    menu.innerHTML = `
        <div class="menu-item" onclick="addToFavorites('${title}', '${artist}')" style="padding: 0.5rem; cursor: pointer; border-radius: 0.375rem; transition: background 0.2s; display: flex; align-items: center; gap: 0.5rem;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'">
            <i class="fas fa-heart"></i> Add to Favorites
        </div>
        <div class="menu-item" onclick="addToPlaylist('${title}', '${artist}')" style="padding: 0.5rem; cursor: pointer; border-radius: 0.375rem; transition: background 0.2s; display: flex; align-items: center; gap: 0.5rem;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'">
            <i class="fas fa-plus"></i> Add to Playlist
        </div>
        <div class="menu-item" onclick="shareSong('${title}', '${artist}')" style="padding: 0.5rem; cursor: pointer; border-radius: 0.375rem; transition: background 0.2s; display: flex; align-items: center; gap: 0.5rem;" onmouseover="this.style.background='var(--hover-bg)'" onmouseout="this.style.background='transparent'">
            <i class="fas fa-share"></i> Share Song
        </div>
    `;
    
    // Position menu
    const rect = card.getBoundingClientRect();
    menu.style.left = `${rect.right - 160}px`;
    menu.style.top = `${rect.top + 40}px`;
    
    document.body.appendChild(menu);
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }, 100);
}

function updateNowPlayingCard(activeIndex) {
    const songCards = document.querySelectorAll('.song-card');
    
    songCards.forEach((card, index) => {
        const playBtn = card.querySelector('.play-btn i');
        if (playBtn) {
            if (index === activeIndex) {
                playBtn.className = 'fas fa-pause';
                card.style.borderColor = 'var(--primary-color)';
                card.style.boxShadow = '0 0 20px rgba(255, 215, 0, 0.3)';
            } else {
                playBtn.className = 'fas fa-play';
                card.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                card.style.boxShadow = 'var(--shadow-md)';
            }
        }
    });
}

// ===== VIEW TOGGLE =====
function setupViewToggle() {
    const viewBtns = document.querySelectorAll('.view-btn');
    const songGrid = document.getElementById('songGrid');
    
    if (!viewBtns.length || !songGrid) return;
    
    viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            
            // Update active button
            viewBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update grid view
            if (view === 'list') {
                songGrid.style.gridTemplateColumns = '1fr';
                songGrid.querySelectorAll('.song-card').forEach(card => {
                    card.style.display = 'flex';
                    card.style.height = '80px';
                    const image = card.querySelector('.song-image');
                    if (image) image.style.height = '60px';
                });
                showToast('Switched to list view', 'info');
            } else {
                songGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(280px, 1fr))';
                songGrid.querySelectorAll('.song-card').forEach(card => {
                    card.style.display = 'block';
                    card.style.height = 'auto';
                    const image = card.querySelector('.song-image');
                    if (image) image.style.height = '180px';
                });
                showToast('Switched to grid view', 'info');
            }
        });
    });
}

// ===== PAGE ANIMATIONS =====
function setupPageAnimations() {
    // Animate song cards on load
    const songCards = document.querySelectorAll('.song-card');
    
    songCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
    
    // Animate hero elements
    const heroElements = document.querySelectorAll('.mood-hero-content > *');
    heroElements.forEach((element, index) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            element.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, (index + 1) * 200);
    });
}

// ===== UTILITY FUNCTIONS =====
function addToFavorites(title, artist) {
    showToast(`Added "${title}" to favorites! ❤️`, 'success');
    
    // Save to localStorage
    const favorites = JSON.parse(localStorage.getItem('moodtunes_favorites') || '[]');
    const song = { title, artist, mood: 'happy', timestamp: Date.now() };
    
    if (!favorites.some(fav => fav.title === title && fav.artist === artist)) {
        favorites.push(song);
        localStorage.setItem('moodtunes_favorites', JSON.stringify(favorites));
    }
}

function addToPlaylist(title, artist) {
    showToast(`"${title}" ready to add to playlist! 📝`, 'info');
}

function shareSong(title, artist) {
    if (navigator.share) {
        navigator.share({
            title: `${title} - ${artist}`,
            text: `Check out this happy song: ${title} by ${artist}`,
            url: window.location.href
        });
    } else {
        const text = `Check out this happy song: ${title} by ${artist} - ${window.location.href}`;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('Song link copied to clipboard! 📋', 'success');
            });
        } else {
            showToast('Share: ' + text, 'info');
        }
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    // Try to use global toast function first
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
        return;
    }
    
    // Fallback toast implementation
    console.log(`${type.toUpperCase()}: ${message}`);
    
    const toastContainer = document.getElementById('toastContainer');
    if (toastContainer) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Fade in
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toastContainer.contains(toast)) {
                    toastContainer.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

console.log('🎶 Happy Mood Page Script Loaded Successfully!');
