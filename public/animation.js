document.addEventListener('DOMContentLoaded', () => {
    // Ensure military theme classes are applied
    document.body.classList.add('military-theme', 'animation-page');
    
    const introOverlay = document.getElementById('intro-overlay');
    const introText = document.getElementById('intro-text');

    const params = new URLSearchParams(window.location.search);
    const author = params.get('author');

    let introLines = [
        "INITIALISATION DES SYSTÈMES...",
        "PROTOCOLES NOYAU EN LIGNE.",
        "CHARGEMENT DE L'INTERFACE VISUELLE.",
        "PROJET: M-INTV-2026",
        "ANALYSE DES PARAMÈTRES DE MISSION.",
        "DÉMARRAGE DE LA SÉQUENCE D'ANIMATION.",
        "",
        "=== SÉQUENCE DE BOOT MILITAIRE ===",
        "DIAGNOSTIC SYSTÈME EN COURS...",
        "✓ PROCESSEUR TACTIQUE: OPÉRATIONNEL",
        "✓ MÉMOIRE SÉCURISÉE: 100% INTÉGRITÉ",
        "✓ RÉSEAU CRYPTÉ: CONNEXION ÉTABLIE",
        "✓ CAPTEURS GÉOGRAPHIQUES: CALIBRÉS",
        "✓ INTERFACE HUD: INITIALISÉE",
        "",
        "VÉRIFICATION PROTOCOLES DE SÉCURITÉ...",
        "✓ CHIFFREMENT AES-256: ACTIVÉ",
        "✓ AUTHENTIFICATION BIOMÉTRIQUE: PRÊTE",
        "✓ PARE-FEU TACTIQUE: OPÉRATIONNEL",
        "✓ LOGS SÉCURISÉS: ACTIVÉS",
        "",
        "INITIALISATION MODULES TACTIQUES...",
        "✓ SYSTÈME DE COORDONNÉES MGRS: CHARGÉ",
        "✓ CALCULATEUR BALISTIQUE: EN LIGNE",
        "✓ RADAR DE SURVEILLANCE: ACTIF",
        "✓ COMMUNICATIONS SÉCURISÉES: PRÊTES",
        "",
        "AUTHENTIFICATION UTILISATEUR...",
        "SCAN BIOMÉTRIQUE EN COURS...",
        "✓ IDENTITÉ CONFIRMÉE",
        "✓ NIVEAU D'AUTORISATION: OPÉRATEUR",
        "✓ ACCÈS SYSTÈME: ACCORDÉ",
        "",
        "TOUS LES SYSTÈMES OPÉRATIONNELS",
        "PRÊT POUR MISSION TACTIQUE"
    ];

    if (author) {
        introLines.splice(3, 0, `AUTEUR: ${decodeURIComponent(author).toUpperCase()}`);
    }

    // Keep track of displayed lines for scrolling effect
    let displayedLines = [];
    let currentLineContent = '';
    const maxVisibleLines = 6;

    function typeWriter(lineIndex, charIndex) {
        if (lineIndex >= introLines.length) {
            if (window.militarySystem && window.militarySystem.audio) {
                window.militarySystem.audio.play('success');
            }
            setTimeout(fadeOutIntro, 1500);
            return;
        }

        const line = introLines[lineIndex];
        
        if (line === "") {
            displayedLines.push("<br>");
            updateDisplay();
            setTimeout(() => typeWriter(lineIndex + 1, 0), 200);
            return;
        }
        
        if (charIndex === 0) {
            currentLineContent = '';
        }
        
        if (charIndex < line.length) {
            const char = line.charAt(charIndex);
            
            if (line.startsWith('✓')) {
                if (charIndex === 0) currentLineContent = '<span class="military-text-success">';
                currentLineContent += char;
                if (charIndex === line.length - 1) currentLineContent += '</span>';
            } else if (line.includes('===')) {
                if (charIndex === 0) currentLineContent = '<span class="military-text-accent military-uppercase" style="font-weight:bold;">';
                currentLineContent += char;
                if (charIndex === line.length - 1) currentLineContent += '</span>';
            } else if (line.includes('SCAN') || line.includes('EN COURS')) {
                if (charIndex === 0) currentLineContent = '<span class="military-text-warning military-pulse">';
                currentLineContent += char;
                if (charIndex === line.length - 1) currentLineContent += '</span>';
            } else if (line.includes('TOUS LES SYSTÈMES') || line.includes('PRÊT POUR MISSION')) {
                if (charIndex === 0) currentLineContent = '<span class="military-text-primary military-glow" style="font-weight:bold; font-size:1.1em;">';
                currentLineContent += char;
                if (charIndex === line.length - 1) currentLineContent += '</span>';
            } else {
                currentLineContent += char;
            }
            
            updateDisplay();
            
            let speed = 25;
            if (line.startsWith('✓')) speed = 10;
            else if (line.includes('===')) speed = 40;
            
            if (window.militarySystem && window.militarySystem.audio && charIndex % 2 === 0) {
                window.militarySystem.audio.play('click', { volume: 0.1 });
            }
            
            setTimeout(() => typeWriter(lineIndex, charIndex + 1), speed);
        } else {
            displayedLines.push(currentLineContent);
            if (displayedLines.length > maxVisibleLines) displayedLines.shift();
            
            updateDisplay();
            
            if (window.militarySystem && window.militarySystem.audio) {
                if (line.startsWith('✓')) window.militarySystem.audio.play('success', { volume: 0.2 });
                else if (line.includes('===')) window.militarySystem.audio.play('alert', { volume: 0.3 });
                else if (line.includes('SCAN')) window.militarySystem.audio.play('warning', { volume: 0.2 });
            }
            
            let pause = 250;
            if (line.startsWith('✓')) pause = 100;
            else if (line.includes('===')) pause = 600;
            
            setTimeout(() => typeWriter(lineIndex + 1, 0), pause);
        }
    }

    function updateDisplay() {
        let content = [...displayedLines];
        if (currentLineContent && !displayedLines.includes(currentLineContent)) {
            content.push(currentLineContent);
        }
        if (content.length > maxVisibleLines) content = content.slice(-maxVisibleLines);
        introText.innerHTML = content.join('\n');
    }

    function fadeOutIntro() {
        showBootProgress();
        setTimeout(() => {
            introOverlay.classList.add('hidden');
            setTimeout(startMainAnimation, 1000);
        }, 2000);
    }

    function showBootProgress() {
        const progressContainer = document.createElement('div');
        progressContainer.style.cssText = "width: 80%; margin: 20px auto;";
        
        if (window.militarySystem && window.militarySystem.progress) {
            const progressId = window.militarySystem.progress.createProgressBar(progressContainer, {
                label: 'CHARGEMENT DES SYSTÈMES TACTIQUES...',
                type: 'success',
                animated: true
            });

            let progress = 0;
            const interval = setInterval(() => {
                progress += Math.random() * 15 + 5;
                if (progress >= 100) {
                    progress = 100;
                    window.militarySystem.progress.updateProgress(progressId, 100, 'SYSTÈMES PRÊTS');
                    clearInterval(interval);
                    if (window.militarySystem.audio) window.militarySystem.audio.play('success');
                } else {
                    const msgs = ['CHARGEMENT MODULES...', 'INITIALISATION PROTOCOLES...', 'CALIBRAGE CAPTEURS...', 'ÉTABLISSEMENT LIAISON...', 'VÉRIFICATION INTÉGRITÉ...'];
                    const msg = msgs[Math.floor((progress / 100) * msgs.length)];
                    window.militarySystem.progress.updateProgress(progressId, progress, msg);
                }
            }, 150);
        }
        introOverlay.appendChild(progressContainer);
    }

    function startMainAnimation() {
        introOverlay.style.opacity = '0';
        setTimeout(() => introOverlay.style.display = 'none', 1000);
        
        const output = document.getElementById('output');
        const mapElement = document.getElementById('mapid');
        const params = new URLSearchParams(window.location.search);
        const text = params.get('text');
        let lat = parseFloat(params.get('lat')) || 48.8566;
        let lon = parseFloat(params.get('lon')) || 2.3522;
        const finalZoom = parseInt(params.get('zoom')) || 15;
        const converter = new showdown.Converter();
        
        mapElement.style.visibility = 'visible';
        mapElement.style.opacity = '1';
        output.style.visibility = 'visible';
        output.style.opacity = '1';

        const map = L.map('mapid', { zoomControl: false }).setView([lat, lon], 2);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {}).addTo(map);

        window.map = map;

        if (window.militarySystem && window.militarySystem.hud) {
            window.militarySystem.hud.updateCoordinates(lat, lon);
            window.militarySystem.hud.setOriginCoordinates(lat, lon);
            
            map.on('moveend', () => {
                const center = map.getCenter();
                window.militarySystem.hud.updateCoordinates(center.lat, center.lng);
            });
        }

        if (text) {
            const animationDuration = text.length * 50;
            L.marker([lat, lon]).addTo(map);
            map.flyTo([lat, lon], finalZoom, { duration: animationDuration / 1000 });

            let i = 0;
            function type() {
                if (i <= text.length) {
                    output.innerHTML = converter.makeHtml(text.substring(0, i));
                    output.scrollTop = output.scrollHeight;
                    i++;
                    if (window.militarySystem && window.militarySystem.audio && i % 3 === 0) {
                        window.militarySystem.audio.play('click', { volume: 0.05 });
                    }
                    setTimeout(type, 30);
                }
            }
            type();
        }
        
        if (window.militarySystem && window.militarySystem.audio) {
            window.militarySystem.audio.play('boot');
        }
    }
    
    typeWriter(0, 0);
});