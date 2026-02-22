/**
 * MILITARY BRIEFING ANIMATION - CoD MW2 Style
 * Cinematic mission briefing sequence with phased animations
 * Includes TTS (Text-to-Speech) synchronized with briefing text display
 */

document.addEventListener('DOMContentLoaded', () => {
    // ================================================================
    // CONFIGURATION & PARAMS
    // ================================================================
    const params = new URLSearchParams(window.location.search);
    const text = params.get('text') || 'No briefing content provided.';
    const author = params.get('author') ? decodeURIComponent(params.get('author')).toUpperCase() : '';
    const lat = parseFloat(params.get('lat')) || 48.8566;
    const lon = parseFloat(params.get('lon')) || 2.3522;
    const finalZoom = parseInt(params.get('zoom')) || 15;
    const converter = new showdown.Converter();

    // Generate mission codename from text
    const missionWords = ['SHADOW', 'IRON', 'GHOST', 'VIPER', 'THUNDER', 'FALCON', 'STORM', 'WOLF', 'EAGLE', 'COBRA', 'PHOENIX', 'TITAN', 'RAPTOR', 'HAMMER', 'SPECTRE'];
    const missionSuffixes = ['STRIKE', 'DAWN', 'FURY', 'WATCH', 'FORGE', 'SHIELD', 'SPEAR', 'BLADE', 'CREST', 'APEX'];
    const hashCode = text.split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0);
    const codename = missionWords[Math.abs(hashCode) % missionWords.length] + ' ' + missionSuffixes[Math.abs(hashCode >> 8) % missionSuffixes.length];

    // Date-Time Group (military format)
    const now = new Date();
    const dtg = buildDTG(now);

    function buildDTG(date) {
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const d = String(date.getUTCDate()).padStart(2, '0');
        const h = String(date.getUTCHours()).padStart(2, '0');
        const m = String(date.getUTCMinutes()).padStart(2, '0');
        return `${d}${h}${m}Z ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
    }

    function formatTime(date) {
        const h = String(date.getUTCHours()).padStart(2, '0');
        const m = String(date.getUTCMinutes()).padStart(2, '0');
        const s = String(date.getUTCSeconds()).padStart(2, '0');
        return `${h}:${m}:${s}Z`;
    }

    // Convert lat/lon to rough MGRS (simplified)
    function toMGRS(latitude, longitude) {
        const zone = Math.floor((longitude + 180) / 6) + 1;
        const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        const bandLetter = letters[Math.floor((latitude + 80) / 8)] || 'X';
        const easting = String(Math.floor(((longitude % 6) + 6) % 6 * 100000 / 6)).padStart(5, '0');
        const northing = String(Math.floor(((latitude % 8) + 8) % 8 * 100000 / 8)).padStart(5, '0');
        return `${zone}${bandLetter} ${easting.substring(0, 2)} ${easting.substring(2)} ${northing.substring(0, 2)}${northing.substring(2)}`;
    }

    // ================================================================
    // TTS (TEXT-TO-SPEECH) MODULE
    // Pre-fetches audio during early phases, plays synchronized
    // with the briefing text display in phase 3.
    // ================================================================
    let ttsAudioBuffer = null;   // Pre-fetched audio blob URL
    let ttsAvailable = false;    // Whether TTS endpoint responded OK
    let ttsDuration = 0;         // Duration of the TTS audio in seconds

    /**
     * Strip URLs and web links from text before sending to TTS.
     * The user explicitly requested: "sans dire les liens web"
     */
    function stripUrlsFromText(inputText) {
        let cleaned = inputText;
        // Remove http/https URLs
        cleaned = cleaned.replace(/https?:\/\/[^\s)>\]]+/g, '');
        // Remove www. URLs
        cleaned = cleaned.replace(/www\.[^\s)>\]]+/g, '');
        // Remove markdown links: [text](url) -> text
        cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
        // Remove bare angle-bracket links: <url>
        cleaned = cleaned.replace(/<https?:\/\/[^>]+>/g, '');
        // Clean up leftover double spaces and empty parentheses
        cleaned = cleaned.replace(/\(\s*\)/g, '');
        cleaned = cleaned.replace(/\s{2,}/g, ' ');
        return cleaned.trim();
    }

    /**
     * Detect the language of the text (basic heuristic).
     * Checks for common French words/patterns first, then defaults.
     */
    function detectLanguage(inputText) {
        const lower = inputText.toLowerCase();
        // French indicators
        const frenchWords = ['le ', 'la ', 'les ', 'des ', 'un ', 'une ', 'du ', 'de ', 'et ', 'est ', 'que ', 'qui ', 'dans ', 'pour ', 'avec ', 'sur ', 'pas ', 'nous ', 'vous ', 'sont ', 'cette ', 'mais ', 'aussi ', 'comme ', 'par ', 'plus '];
        const frenchCount = frenchWords.reduce((count, word) => count + (lower.split(word).length - 1), 0);

        // English indicators
        const englishWords = ['the ', 'and ', 'is ', 'are ', 'was ', 'were ', 'have ', 'has ', 'will ', 'would ', 'could ', 'should ', 'this ', 'that ', 'with ', 'from ', 'they ', 'been ', 'which ', 'their '];
        const englishCount = englishWords.reduce((count, word) => count + (lower.split(word).length - 1), 0);

        if (frenchCount > englishCount) return 'fr';
        if (englishCount > frenchCount) return 'en';
        return 'fr'; // Default to French
    }

    /**
     * Pre-fetch TTS audio from the server.
     * Called during phase 1/2 so audio is ready for phase 3.
     */
    async function prefetchTTS() {
        const cleanedText = stripUrlsFromText(text);
        if (!cleanedText || cleanedText.length < 5) {
            console.log('TTS: Text too short, skipping');
            return;
        }

        const lang = detectLanguage(cleanedText);
        console.log(`TTS: Pre-fetching audio (lang=${lang}, text=${cleanedText.length} chars)`);

        try {
            const response = await fetch('/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: cleanedText, lang: lang })
            });

            if (!response.ok) {
                console.warn(`TTS: Server returned ${response.status} - audio narration disabled`);
                return;
            }

            const audioBlob = await response.blob();
            if (audioBlob.size < 100) {
                console.warn('TTS: Audio response too small, likely empty');
                return;
            }

            ttsAudioBuffer = URL.createObjectURL(audioBlob);

            // Get audio duration by loading into a temporary Audio element
            const tempAudio = new Audio(ttsAudioBuffer);
            await new Promise((resolve, reject) => {
                tempAudio.addEventListener('loadedmetadata', () => {
                    ttsDuration = tempAudio.duration;
                    console.log(`TTS: Audio ready - duration=${ttsDuration.toFixed(1)}s, size=${(audioBlob.size / 1024).toFixed(1)}KB`);
                    resolve();
                });
                tempAudio.addEventListener('error', (e) => {
                    console.warn('TTS: Error loading audio metadata', e);
                    reject(e);
                });
                // Timeout after 10 seconds
                setTimeout(() => {
                    if (ttsDuration === 0) {
                        console.warn('TTS: Metadata load timeout');
                        reject(new Error('timeout'));
                    }
                }, 10000);
            });

            ttsAvailable = true;
        } catch (err) {
            console.warn('TTS: Pre-fetch failed -', err.message || err);
            ttsAvailable = false;
        }
    }

    /**
     * Play the pre-fetched TTS audio using the page's <audio> element.
     * Returns the Audio element so we can track playback state.
     */
    function startTTSPlayback() {
        if (!ttsAvailable || !ttsAudioBuffer) {
            console.log('TTS: No audio available, text-only mode');
            return null;
        }

        const audioEl = document.getElementById('audio');
        if (!audioEl) {
            console.warn('TTS: No <audio> element found');
            return null;
        }

        audioEl.src = ttsAudioBuffer;
        audioEl.volume = 1.0;
        audioEl.play().catch(err => {
            console.warn('TTS: Autoplay blocked -', err.message);
        });

        console.log('TTS: Playback started');
        return audioEl;
    }

    // ================================================================
    // PHASE MANAGEMENT
    // ================================================================
    let map = null;
    let mapBg = null;

    function showPhase(phaseId, duration) {
        return new Promise(resolve => {
            // Hide all phases
            document.querySelectorAll('.phase').forEach(p => {
                p.classList.remove('active');
                p.classList.add('fade-out');
            });

            setTimeout(() => {
                document.querySelectorAll('.phase').forEach(p => p.classList.remove('fade-out'));
                const phase = document.getElementById(phaseId);
                if (phase) {
                    phase.classList.add('active');
                    phase.classList.add('fade-in');
                    setTimeout(() => phase.classList.remove('fade-in'), 800);
                }
                if (duration) {
                    setTimeout(resolve, duration);
                } else {
                    resolve();
                }
            }, 600);
        });
    }

    // ================================================================
    // PHASE 0: BLACK SCREEN (2 seconds)
    // ================================================================
    async function phase0_black() {
        await showPhase('phase-black', 2000);
    }

    // ================================================================
    // PHASE 1: CLASSIFICATION + MISSION NAME (6 seconds)
    // ================================================================
    async function phase1_intro() {
        await showPhase('phase-intro', 0);

        // Set dynamic content
        document.getElementById('mission-codename').textContent = codename;
        document.getElementById('mission-dtg').textContent = dtg;
        if (author) {
            document.getElementById('mission-subtitle').textContent = `BRIEFING OFFICER: ${author}`;
        }

        // Animate elements in sequence
        const classification = document.getElementById('intro-classification');
        const missionBlock = document.getElementById('intro-mission-block');
        const bottomBar = document.getElementById('intro-bottom-bar');

        // Classification fades in
        await delay(400);
        classification.classList.add('visible');

        // Mission block slides up
        await delay(1200);
        missionBlock.classList.add('visible');

        // Glitch effect on codename
        await delay(800);
        const codenameEl = document.getElementById('mission-codename');
        codenameEl.classList.add('glitch-active');
        await delay(600);
        codenameEl.classList.remove('glitch-active');

        // Bottom bar slides in
        await delay(400);
        bottomBar.classList.add('visible');

        // Hold for reading
        await delay(2500);
    }

    // ================================================================
    // PHASE 2: MAP ZOOM (8 seconds)
    // ================================================================
    async function phase2_map() {
        await showPhase('phase-map', 0);

        const mapEl = document.getElementById('mapid');
        mapEl.style.width = '100%';
        mapEl.style.height = '100%';

        // Initialize Leaflet map
        map = L.map('mapid', {
            zoomControl: false,
            attributionControl: false,
            keyboard: false,
            dragging: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
            touchZoom: false
        }).setView([lat, lon], 3);

        // Satellite tiles
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19
        }).addTo(map);

        window.map = map;

        // Update HUD
        updateMapHUD(lat, lon, 3);

        // Show HUD elements with animation
        await delay(500);
        document.getElementById('map-hud-top').classList.add('visible');
        document.getElementById('map-hud-bottom').classList.add('visible');

        await delay(500);
        document.getElementById('crosshair').classList.add('visible');

        // Start the cinematic fly-to
        await delay(1000);

        // Intermediate zooms for cinematic effect
        const zoomSteps = [
            { zoom: 6, duration: 2.5 },
            { zoom: 10, duration: 2 },
            { zoom: finalZoom, duration: 2.5 }
        ];

        for (const step of zoomSteps) {
            map.flyTo([lat, lon], step.zoom, {
                duration: step.duration,
                easeLinearity: 0.25
            });

            // Update HUD during flight
            const updateInterval = setInterval(() => {
                const center = map.getCenter();
                const z = map.getZoom();
                updateMapHUD(center.lat, center.lng, z);
            }, 100);

            await delay(step.duration * 1000 + 200);
            clearInterval(updateInterval);
        }

        // Add marker at target
        const markerIcon = L.divIcon({
            className: 'tactical-marker',
            html: `<div class="marker-pulse"></div><div class="marker-center"></div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        L.marker([lat, lon], { icon: markerIcon }).addTo(map);

        // Final HUD update
        updateMapHUD(lat, lon, finalZoom);

        // Hold on target
        await delay(2000);
    }

    function updateMapHUD(latitude, longitude, zoom) {
        const coordsEl = document.getElementById('hud-coords');
        const zoomEl = document.getElementById('hud-zoom');
        const timeEl = document.getElementById('hud-time');
        const mgrsEl = document.getElementById('hud-mgrs');

        if (coordsEl) coordsEl.textContent = `${latitude.toFixed(6)} / ${longitude.toFixed(6)}`;
        if (zoomEl) zoomEl.textContent = `${Math.round(zoom)}x`;
        if (timeEl) timeEl.textContent = formatTime(new Date());
        if (mgrsEl) mgrsEl.textContent = toMGRS(latitude, longitude);
    }

    // ================================================================
    // PHASE 3: BRIEFING TEXT + TTS (synchronized)
    // ================================================================
    async function phase3_briefing() {
        await showPhase('phase-briefing', 0);

        // Initialize background map (clone of main map state)
        const mapBgEl = document.getElementById('mapid-bg');
        mapBgEl.style.width = '50%';
        mapBgEl.style.height = '100%';

        mapBg = L.map('mapid-bg', {
            zoomControl: false,
            attributionControl: false,
            keyboard: false,
            dragging: false,
            scrollWheelZoom: false
        }).setView([lat, lon], finalZoom);

        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19
        }).addTo(mapBg);

        // Add marker
        const markerIcon = L.divIcon({
            className: 'tactical-marker',
            html: `<div class="marker-pulse"></div><div class="marker-center"></div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });
        L.marker([lat, lon], { icon: markerIcon }).addTo(mapBg);

        // Update mini HUD
        document.getElementById('mini-lat').textContent = lat.toFixed(6);
        document.getElementById('mini-lon').textContent = lon.toFixed(6);
        document.getElementById('mini-zoom').textContent = `${finalZoom}x`;

        // Show mini HUD
        await delay(300);
        document.getElementById('mini-hud-left').classList.add('visible');

        // Slide in briefing panel
        await delay(500);
        const panel = document.getElementById('briefing-panel');
        panel.classList.add('visible');

        // Set footer
        if (author) {
            document.getElementById('briefing-author').textContent = `BRIEFING OFFICER: ${author}`;
        }
        document.getElementById('briefing-timestamp').textContent = dtg;

        // Start TTS playback + synchronized text typing
        await delay(800);

        // Start TTS audio playback (if available)
        const ttsAudioEl = startTTSPlayback();

        // Type the briefing text, synchronized with audio duration
        await typeTextSynced(text, ttsAudioEl);

        // Show footer
        document.getElementById('briefing-footer').classList.add('visible');

        // Hold for reading / let audio finish
        if (ttsAudioEl && !ttsAudioEl.ended) {
            // Wait for audio to finish plus a small buffer
            await new Promise(resolve => {
                ttsAudioEl.addEventListener('ended', () => {
                    setTimeout(resolve, 1500);
                });
                // Safety timeout: if audio takes too long, move on after 2 minutes
                setTimeout(resolve, 120000);
            });
        } else {
            const holdTime = Math.max(3000, Math.min(text.length * 20, 10000));
            await delay(holdTime);
        }
    }

    /**
     * Type briefing text synchronized with TTS audio.
     * If TTS is available, typing speed adjusts to match audio duration.
     * If TTS is unavailable, falls back to a fixed typing speed.
     */
    async function typeTextSynced(fullText, audioElement) {
        const contentEl = document.getElementById('briefing-content');
        const htmlContent = converter.makeHtml(fullText);

        // Create a temporary element to parse the HTML
        const temp = document.createElement('div');
        temp.innerHTML = htmlContent;

        // Get plain text for character counting
        const plainText = temp.textContent || temp.innerText;
        const totalChars = plainText.length;

        if (totalChars === 0) {
            contentEl.innerHTML = htmlContent;
            return;
        }

        // Calculate typing speed based on TTS audio duration
        let msPerChar;
        if (ttsAvailable && ttsDuration > 0) {
            // Sync typing with audio: total audio time / total chars
            // Subtract a small buffer (1.5s) so text finishes slightly before audio
            const availableTime = Math.max((ttsDuration - 1.5) * 1000, totalChars * 10);
            msPerChar = availableTime / totalChars;
            console.log(`TTS Sync: ${totalChars} chars over ${(availableTime / 1000).toFixed(1)}s = ${msPerChar.toFixed(1)}ms/char`);
        } else {
            // No TTS: use default typing speed
            msPerChar = 20;
            console.log(`No TTS: Using default speed ${msPerChar}ms/char`);
        }

        // Clamp to reasonable range: min 5ms, max 80ms per char
        msPerChar = Math.max(5, Math.min(80, msPerChar));

        let charIndex = 0;

        return new Promise(resolve => {
            function type() {
                if (charIndex <= totalChars) {
                    // Show progressively more of the full HTML
                    const ratio = charIndex / totalChars;
                    const htmlCharCount = Math.floor(ratio * htmlContent.length);

                    // Use the full HTML up to the right proportion
                    contentEl.innerHTML = htmlContent.substring(0, htmlCharCount);
                    contentEl.scrollTop = contentEl.scrollHeight;

                    charIndex++;

                    // Slightly slower at the very start for dramatic effect
                    const speed = charIndex < 15 ? msPerChar * 2 : msPerChar;
                    setTimeout(type, speed);
                } else {
                    // Ensure full content is shown
                    contentEl.innerHTML = htmlContent;
                    resolve();
                }
            }
            type();
        });
    }

    // ================================================================
    // PHASE 4: END CARD (5 seconds)
    // ================================================================
    async function phase4_end() {
        await showPhase('phase-end', 0);

        const detailsEl = document.getElementById('end-details');
        detailsEl.innerHTML = `
            <div class="end-detail-row"><span class="end-label">OPERATION</span><span class="end-value">${codename}</span></div>
            <div class="end-detail-row"><span class="end-label">DTG</span><span class="end-value">${dtg}</span></div>
            <div class="end-detail-row"><span class="end-label">AO COORDS</span><span class="end-value">${lat.toFixed(4)}N / ${lon.toFixed(4)}E</span></div>
            ${author ? `<div class="end-detail-row"><span class="end-label">OFFICER</span><span class="end-value">${author}</span></div>` : ''}
        `;

        // Animate in
        const endCard = document.querySelector('.end-card');
        await delay(500);
        endCard.classList.add('visible');

        // Hold
        await delay(5000);
    }

    // ================================================================
    // MAIN SEQUENCE
    // ================================================================
    async function runBriefingSequence() {
        try {
            // Start TTS pre-fetch immediately in parallel with phase 0 + 1
            // This gives ~8+ seconds for the audio to download
            const ttsPromise = prefetchTTS();

            await phase0_black();
            await phase1_intro();

            // Ensure TTS is ready before proceeding to map phase
            // (map phase takes ~8s, so TTS has plenty of time)
            await Promise.allSettled([ttsPromise]);

            await phase2_map();
            await phase3_briefing();
            await phase4_end();
        } catch (err) {
            console.error('Briefing sequence error:', err);
        }
    }

    // Start the sequence
    runBriefingSequence();

    // ================================================================
    // UTILITIES
    // ================================================================
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Live clock update
    setInterval(() => {
        const timeEls = document.querySelectorAll('.hud-time');
        timeEls.forEach(el => {
            el.textContent = formatTime(new Date());
        });
    }, 1000);
});
