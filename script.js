// =========================================================================
// DATA LIRIK: "Bergema Sampai Selamanya" - Nadhif Basalamah
// =========================================================================

const lyricsData = [
    [0.0, "Bergema Sampai Selamanya - Nadhif Basalamah"],
    [3.0, "Aku ingin jadi teman nyamanmu"],
    [9.0, "Tempat kau hilangkan keluh kesahmu"],
    [14.2, "Kita berbincang tak karuan tanpa beban"],
    [20.5, "Dan juga khayalan tentang masa depan"],
    [27.5, "Ku tak ingin cepat berlalu (berlalu)"],
    [33.4, "Waktu yang kupunya denganmu"],
    [37.0, "Kita berdansa dan tertawa, gandeng tangan"],
    [43.2, "Semoga bergema sampai selamanya"],
    [50.5, "Dunia pasti ada akhirnya"],
    [57.9, "Bintang-bintang pun ada umurnya"],
    [62.3, "Maka tenang saja, kita di sini berdua, ha-ah"],
    [72.8, "Nikmati sementara yang ada"],
    [86.0, "Bersandar padaku"],
    [89.9, "Taruh di bahuku"],
    [92.3, "Relakan semua, bebas semaumu (bebas semaumu)"],
    [98.0, "Percayalah, ini sayang terlewatkan (terlewatkan)"],
    [104.9, "Kusampaikan dalam nyanyian"],
    [107.0, "Bergema sampai s'lamanya"],
    [132.8, "Dunia pasti ada akhirnya"],
    [138.8, "Bintang-bintang pun ada umurnya"],
    [148.2, "Maka tenang saja, kita di sini berdua"],
    [155.0, "Nikmati sementara yang ada"],
    [160.0, "Dunia pasti ada akhirnya"],
    [165.7, "Bintang-bintang pun ada umurnya"],
    [171.1, "Maka tenang saja, kita di sini berdua"],
    [180.0, "Nikmati sementara yang ada"],
    [185.1, "Semoga bergema selamanya"],
    [190.5, ""],
    [193.0, "Lagu Selesai"]
];

// =========================================================================
// STATE & ELEMEN DOM
// =========================================================================

let audio;
let bgVideo;
let lyricDisplay;
let playBtn;
let rewindBtn;
let forwardBtn;
let muteBtn;
let progressBar;
let volumeBar;
let currentTimeEl;
let totalTimeEl;
let statusLabel;
let shortcutHint;

let lyricElements = [];
let currentLyricIndex = 0;
let isSeeking = false;
let lastVolume = 0.85;

function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateRangeFill(inputEl, ratio) {
    const clamped = Math.max(0, Math.min(1, ratio || 0));
    inputEl.style.setProperty("--fill", `${(clamped * 100).toFixed(2)}%`);
}

function scrollLyricIntoView(element) {
    if (!element || !lyricDisplay) return;
    const containerHeight = lyricDisplay.clientHeight;
    const elementOffsetTop = element.offsetTop;
    const elementHeight = element.clientHeight;
    const scrollTo = elementOffsetTop - containerHeight / 2 + elementHeight / 2;

    lyricDisplay.scrollTo({
        top: scrollTo,
        behavior: "smooth"
    });
}

function syncPlaybackUI(isPlaying) {
    document.body.classList.toggle("is-playing", isPlaying);

    if (playBtn) {
        playBtn.setAttribute("aria-label", isPlaying ? "Jeda lagu" : "Putar lagu");
        playBtn.title = isPlaying ? "Jeda (Enter / Spasi)" : "Putar (Enter / Spasi)";
    }

    if (statusLabel) {
        statusLabel.textContent = isPlaying ? "Sedang Diputar" : (audio && audio.currentTime > 0 ? "Dijeda" : "Siap Diputar");
    }

    if (shortcutHint) {
        shortcutHint.innerHTML = isPlaying
            ? `<kbd>Enter</kbd><span>jeda • klik lirik untuk lompat</span>`
            : `<kbd>Enter</kbd><span>atau klik Play untuk memutar</span>`;
    }

    if (bgVideo && bgVideo.paused) {
        bgVideo.play().catch(() => {});
    }
}

async function togglePlayPause() {
    if (!audio) return;

    try {
        if (audio.paused || audio.ended) {
            if (audio.ended) {
                audio.currentTime = 0;
                currentLyricIndex = 0;
            }
            await audio.play();
        } else {
            audio.pause();
        }
    } catch (err) {
        console.error("Gagal memutar audio:", err);
    }
}

function seekBy(deltaSeconds) {
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + deltaSeconds));
    handleTimeUpdate();
}

function updateProgressUI() {
    if (!audio || isSeeking) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const current = audio.currentTime || 0;

    currentTimeEl.textContent = formatTime(current);
    totalTimeEl.textContent = formatTime(duration);

    if (duration > 0) {
        progressBar.max = duration;
        progressBar.value = current;
        updateRangeFill(progressBar, current / duration);
    }
}

function setActiveLyric(index) {
    if (index < 0 || index >= lyricElements.length) return;

    lyricElements.forEach((el, idx) => {
        el.classList.toggle("active", idx === index);
        el.classList.toggle("passed", idx < index && idx !== 0);
    });

    scrollLyricIntoView(lyricElements[index]);
    currentLyricIndex = index;
}

function handleTimeUpdate() {
    updateProgressUI();

    const currentTime = audio.currentTime;
    let activeIdx = 0;

    for (let i = 0; i < lyricsData.length; i++) {
        const startTime = lyricsData[i][0];
        const nextStartTime = i + 1 < lyricsData.length ? lyricsData[i + 1][0] : Infinity;

        if (currentTime >= startTime && currentTime < nextStartTime) {
            activeIdx = i;
            break;
        }
    }

    if (activeIdx !== currentLyricIndex || !lyricElements[activeIdx].classList.contains("active")) {
        setActiveLyric(activeIdx);
    }
}

function handleEnded() {
    syncPlaybackUI(false);
    if (statusLabel) statusLabel.textContent = "Selesai";
    setActiveLyric(lyricElements.length - 1);
    currentLyricIndex = 0;
}

// =========================================================================
// EFEK HUJAN HALUS PADA CANVAS (MENYATU DENGAN VIDEO SAD)
// =========================================================================

function initRainAtmosphere() {
    const canvas = document.getElementById("rain-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const dropCount = Math.min(110, Math.floor((width * height) / 14000));
    const drops = Array.from({ length: dropCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 12 + Math.random() * 22,
        speed: 4 + Math.random() * 6,
        alpha: 0.08 + Math.random() * 0.22,
        drift: -0.6 - Math.random() * 0.6
    }));

    window.addEventListener("resize", () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    function renderRain() {
        ctx.clearRect(0, 0, width, height);
        ctx.lineCap = "round";

        for (const d of drops) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(198, 218, 255, ${d.alpha})`;
            ctx.lineWidth = 1;
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + d.drift * 2, d.y + d.len);
            ctx.stroke();

            d.x += d.drift;
            d.y += d.speed;

            if (d.y > height + 20 || d.x < -20) {
                d.x = Math.random() * (width + 60);
                d.y = -20;
            }
        }

        requestAnimationFrame(renderRain);
    }

    renderRain();
}

// =========================================================================
// INISIALISASI APLIKASI
// =========================================================================

function initializeKaraoke() {
    audio = document.getElementById("lagu");
    bgVideo = document.getElementById("bg-video");
    lyricDisplay = document.getElementById("lyric-display");
    playBtn = document.getElementById("play-btn");
    rewindBtn = document.getElementById("rewind-btn");
    forwardBtn = document.getElementById("forward-btn");
    muteBtn = document.getElementById("mute-btn");
    progressBar = document.getElementById("progress-bar");
    volumeBar = document.getElementById("volume-bar");
    currentTimeEl = document.getElementById("current-time");
    totalTimeEl = document.getElementById("total-time");
    statusLabel = document.getElementById("status-label");
    shortcutHint = document.getElementById("shortcut-hint");

    if (!audio || !lyricDisplay || !playBtn) {
        console.error("Elemen penting karaoke tidak ditemukan.");
        return;
    }

    audio.volume = lastVolume;
    updateRangeFill(volumeBar, lastVolume);
    updateRangeFill(progressBar, 0);

    // Render lirik ke DOM
    lyricDisplay.innerHTML = "";
    lyricElements = [];

    lyricsData.forEach((data, index) => {
        const p = document.createElement("p");
        p.textContent = data[1];
        p.classList.add("lyric-line");
        if (index === 0 || index === lyricsData.length - 1) {
            p.classList.add("is-prompt");
        }
        if (!data[1]) {
            p.classList.add("is-empty");
        }
        p.id = `lyric-${index}`;
        p.dataset.time = data[0];

        // Klik baris lirik untuk lompat ke bagian tersebut
        p.addEventListener("click", () => {
            if (!data[1]) return;
            audio.currentTime = data[0];
            handleTimeUpdate();
            if (audio.paused) {
                audio.play().catch(() => {});
            }
        });

        lyricDisplay.appendChild(p);
        lyricElements.push(p);
    });

    if (lyricElements.length > 0) {
        setActiveLyric(0);
    }

    // Event listener tombol Play/Pause, Rewind, Forward
    playBtn.addEventListener("click", togglePlayPause);
    rewindBtn.addEventListener("click", () => seekBy(-5));
    forwardBtn.addEventListener("click", () => seekBy(5));

    // Seek bar
    progressBar.addEventListener("input", () => {
        isSeeking = true;
        const val = parseFloat(progressBar.value);
        const max = parseFloat(progressBar.max) || 1;
        currentTimeEl.textContent = formatTime(val);
        updateRangeFill(progressBar, val / max);
    });

    progressBar.addEventListener("change", () => {
        audio.currentTime = parseFloat(progressBar.value);
        isSeeking = false;
        handleTimeUpdate();
    });

    // Volume & Mute
    volumeBar.addEventListener("input", () => {
        const vol = parseFloat(volumeBar.value);
        audio.volume = vol;
        audio.muted = vol === 0;
        if (vol > 0) lastVolume = vol;
        muteBtn.classList.toggle("is-muted", audio.muted);
        updateRangeFill(volumeBar, vol);
    });

    muteBtn.addEventListener("click", () => {
        if (audio.muted || audio.volume === 0) {
            audio.muted = false;
            audio.volume = lastVolume || 0.85;
            volumeBar.value = audio.volume;
        } else {
            lastVolume = audio.volume;
            audio.muted = true;
            volumeBar.value = 0;
        }
        muteBtn.classList.toggle("is-muted", audio.muted);
        updateRangeFill(volumeBar, parseFloat(volumeBar.value));
    });

    // Event audio
    audio.addEventListener("loadedmetadata", updateProgressUI);
    if (audio.readyState >= 1) {
        updateProgressUI();
    }
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("play", () => {
        syncPlaybackUI(true);
        setTimeout(handleTimeUpdate, 60);
    });
    audio.addEventListener("pause", () => {
        if (!audio.ended) syncPlaybackUI(false);
    });
    audio.addEventListener("ended", handleEnded);

    // Keyboard shortcut: Enter (utama) + Spasi + Panah Kiri/Kanan
    document.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            // Cegah double-trigger jika tombol play atau kontrol lain sedang fokus
            const target = e.target;
            if (target === rewindBtn || target === forwardBtn || target === muteBtn) {
                return;
            }
            e.preventDefault();
            togglePlayPause();
        } else if (e.code === "Space") {
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
            if (tag !== "input" && tag !== "button") {
                e.preventDefault();
                togglePlayPause();
            }
        } else if (e.key === "ArrowLeft") {
            if (e.target !== progressBar && e.target !== volumeBar) {
                e.preventDefault();
                seekBy(-5);
            }
        } else if (e.key === "ArrowRight") {
            if (e.target !== progressBar && e.target !== volumeBar) {
                e.preventDefault();
                seekBy(5);
            }
        }
    });

    // Pastikan video sad background tetap berputar mulus
    if (bgVideo) {
        bgVideo.play().catch(() => {});
    }

    initRainAtmosphere();
}

document.addEventListener("DOMContentLoaded", initializeKaraoke);
