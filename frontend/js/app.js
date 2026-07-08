const mediaData = [];

let apikey = localStorage.getItem('apikey') || "";

let watchlist = JSON.parse(localStorage.getItem('myWatchlist')) || [];
let currentFilter = 'all';

let currentItem = null;

function openDetails(id) {
    const item = mediaData.find(m => m.id === id);
    if (!item) return;

    showDetails();

    document.getElementById('modalTitle').innerText = item.title;
    document.getElementById('modalYear').innerText = `${item.year} • ${item.category}`;
    document.getElementById('modalImg').src = item.img;

    const epList = document.getElementById('episodeList');
    const playBtn = document.getElementById('playBtn');
    const openInNewTabBtn = document.getElementById('openInNewTabBtn');
    epList.innerHTML = '';

    currentItem = item;

    if (item.episodes) {
        // Show episode list, hide main play button
        playBtn.style.display = 'none';
        openInNewTabBtn.style.display = 'none';
        item.episodes.forEach((ep, index) => {
            epList.innerHTML += `
                <div style="padding: 10px; background: rgba(255,255,255,0.05); margin-bottom: 5px; border-radius: 5px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">EP ${index + 1}: ${ep.title}</span>
                    <div style="display: flex">
                    <span style="cursor: pointer; color: var(--accent)" onclick="request_dl_link(${item.id}, ${ep.id}, false)">DL Link</span>
                    </div>
                </div>`;
        });
    } else {
        // Show main play button for movies
        playBtn.style.display = 'block';
        openInNewTabBtn.style.display = 'block';
        playBtn.onclick = () => playVideo(item.streamUrl);
        playBtn.innerHTML = `
            <button id="playBtn" style="background: var(--accent); border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">Play Now ▶</button>
        `;
        openInNewTabBtn.innerHTML = `
            <button id="openInNewTabBtn" style="background: var(--accent); border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">Open in new tab ↗</button>
        `;
    }

    document.getElementById('modalOverlay').style.display = 'flex';
}

// 3. View Toggling Logic
function playVideo(url) {
    if(!url) return alert("No stream link available");
    document.getElementById('detailsView').style.display = 'none';
    document.getElementById('playerView').style.display = 'block';
    document.getElementById('videoPlayer').src = url;
}

function showDetails() {
    document.getElementById('detailsView').style.display = 'block';
    document.getElementById('playerView').style.display = 'none';
    document.getElementById('videoPlayer').src = ""; // Stop video on close/back
}

// Update the close modal logic to stop video
document.getElementById('closeModal').onclick = () => {
    document.getElementById('modalOverlay').style.display = 'none';
    document.getElementById('videoPlayer').src = ""; 
};

// 2. Core Functions
function renderCards() {
    const grid = document.getElementById('mediaGrid');
    const term = document.getElementById('searchInput').value.toLowerCase();
    const sortBy = document.getElementById('sortSelect').value;

    // 1. Filter
    let displayData = mediaData.filter(m => {
        const matchesSearch = m.title.toLowerCase().includes(term);
        const matchesTab = (currentFilter === 'all') || watchlist.includes(m.id);
        return matchesSearch && matchesTab;
    });

    // 2. Sort
    displayData.sort((a, b) => {
        if (sortBy === 'az') return a.title.localeCompare(b.title);
        if (sortBy === 'newest') return b.year - a.year;
        if (sortBy === 'oldest') return a.year - b.year;
    });

    // 3. Render
    grid.innerHTML = displayData.map(item => {
        const isAdded = watchlist.includes(item.id);

        return `
    <div class="card">
        <img src="Checkerboard.png" class="card-img" id="poster-${item.id}" onclick="openDetails(${item.id})">
            <div class="card-info">
                <h3 class="card-title">${item.title}</h3>
                <!-- Re-added Year and Category below -->
                <p class="card-meta">${item.year} • ${item.category}</p>
                <button class="watchlist-btn ${isAdded ? 'remove' : 'add'}"
                    onclick="toggleWatchlist(${item.id})">
                    ${isAdded ? '− Remove' : '+ Watchlist'}
                </button>
            </div>
    </div>
    `;
    }).join('');

    displayData.forEach(item => {
        const img = document.getElementById(`poster-${item.id}`);
        loadPosterAsync(item, img);
    });
}

function reloadPosters() {

    if (!confirm("Re-download all posters?")) return;

    posterCache = {};
    localStorage.removeItem("posterCache");

    renderCards();
}

// Clear all items from the watchlist and reset localStorage
function clearWatchlist() {
    if (confirm("Are you sure you want to clear your entire watchlist?")) {
        watchlist = [];
        localStorage.setItem('myWatchlist', JSON.stringify(watchlist));
        updateCounts();
        renderCards();
    }
}

function toggleWatchlist(id) {
    if (watchlist.includes(id)) {
        watchlist = watchlist.filter(itemId => itemId !== id);
    } else {
        watchlist.push(id);
    }
    localStorage.setItem('myWatchlist', JSON.stringify(watchlist));
    renderCards();
    updateCounts();
}

function setFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll('aside p').forEach(p => p.classList.remove('active'));
    event.target.classList.add('active');
    renderCards();
}

function updateCounts() {
    document.getElementById('watchlistCount').innerText = watchlist.length;
}

function openInNewTab(url) {
    if (!url) return alert("No stream link available");
    // Opens player.html and passes the video link as a query parameter
    window.open(`player.html?url=${encodeURIComponent(url)}`, '_blank');
}

function addTorrent() {
    document.getElementById('torrentModal').style.display = 'flex';
}

function closeTorrentModal() {
    document.getElementById('torrentModal').style.display = 'none';
}

function submitTorrent() {
    const magnet = document.getElementById('magnetInput').value;
    const seed = document.getElementById('seedInput').value;

    if (!magnet) return alert("Please paste a magnet link!");

    alert(`Adding Torrent: ${magnet}, ${seed}`);
    
    closeTorrentModal();
    document.getElementById('magnetInput').value = ''; // Reset
}

function setStatusText(text, color) {
    const col = color || "#fff";
    const statusText = document.getElementById("statusText");
    statusText.textContent = text;
    statusText.style.color = col;
}

function hideNavButtons() {
    document.getElementById('addTorrentBtn').style.display = 'none';
    document.getElementById('fetchListBtn').style.display = 'none';
}

function showNavButttons() {
    document.getElementById('addTorrentBtn').style.display = 'block';
    document.getElementById('fetchListBtn').style.display = 'block';
}

function closeSettingsModal() {
    document.getElementById('settingsModal').style.display = 'none';
}

function openSettingsModal() {
    document.getElementById('settingsModal').style.display = 'flex';
    document.getElementById('apiKeyInput').value = localStorage.getItem('apikey');
}

function setAPIKey() {
    localStorage.setItem('apikey', document.getElementById('apiKeyInput').value);
    if (apikey == "") {
        hideNavButtons();
        setStatusText("Please configure TorBox API key in settings", "#d51010");
    }
    else {
        showNavButttons();
    }
}

// 3. Setup Listeners
document.getElementById('searchInput').addEventListener('input', renderCards);
updateCounts();
renderCards();

process_get_mylist();
setStatusText("");
// if (apikey == "") {
    // hideNavButtons();
    // setStatusText("Please configure TorBox API key in settings", "#d51010");
// }