document.addEventListener('DOMContentLoaded', () => {
    const introOverlay = document.getElementById('intro-overlay');
    const introText = document.getElementById('intro-text');
    const map = document.getElementById('mapid');
    const output = document.getElementById('output');

    const params = new URLSearchParams(window.location.search);
    const author = params.get('author');

    let introLines = [
        "INITIALISATION DES SYSTÈMES...",
        "PROTOCOLES NOYAU EN LIGNE.",
        "CHARGEMENT DE L'INTERFACE VISUELLE.",
        "PROJET: M-INTV-2025",
        "ANALYSE DES PARAMÈTRES DE MISSION.",
        "DÉMARRAGE DE LA SÉQUENCE D'ANIMATION.",
        "",
        "=== SÉQUENCE DE BOOT MILITAIRE ===",
        "DIAGNOSTIC SYSTÈME EN COURS...",
        "✓ PROCESSEUR TACTIQUE: OPÉRATIONNEL",
        "✓ MÉMOIRE SÉCURISÉE: 100% INTÉGRITÉ",
        "✓ RÉSEAU CRYPTÉ: CONNEXION ÉTABLIE",
        "",
        "VÉRIFICATION PROTOCOLES DE SÉCURITÉ...",
        "✓ CHIFFREMENT AES-256: ACTIVÉ",
        "✓ AUTHENTIFICATION BIOMÉTRIQUE: PRÊTE",
        "",
        "INITIALISATION MODULES TACTIQUES...",
        "✓ SYSTÈME DE COORDONNÉES MGRS: CHARGÉ",
        "✓ RADAR DE SURVEILLANCE: ACTIF",
        "",
        "AUTHENTIFICATION UTILISATEUR...",
        "SCAN BIOMÉTRIQUE EN COURS...",
        "✓ IDENTITÉ CONFIRMÉE",
        "",
        "TOUS LES SYSTÈMES OPÉRATIONNELS",
        "PRÊT POUR MISSION TACTIQUE"
    ];

    if (author) {
        introLines.splice(3, 0, `AUTEUR: ${decodeURIComponent(author).toUpperCase()}`);
    }

    // Variables pour le suivi de l'affichage
    let displayedLines = [];
    let currentLineContent = '';
    const maxVisibleLines = 4;

    // Fonction pour afficher les lignes actuelles
    function updateDisplay() {
        let displayContent = [...displayedLines];
        if (currentLineContent) {
            displayContent.push(currentLineContent);
        }
        
        // Limiter au nombre maximum de lignes visibles
        if (displayContent.length > maxVisibleLines) {
            displayContent = displayContent.slice(-maxVisibleLines);
        }
        
        // Mettre à jour l'affichage
        introText.innerHTML = displayContent.join('<br>');
        introText.scrollTop = introText.scrollHeight;
    }

    // Fonction pour l'effet machine à écrire
    async function typeWriter(lineIndex = 0, charIndex = 0) {
        if (lineIndex >= introLines.length) {
            // Fin de l'intro, attendre avant de passer à l'animation principale
            await new Promise(resolve => setTimeout(resolve, 3000));
            fadeOutIntro();
            return;
        }

        const line = introLines[lineIndex];
        
        // Gérer les lignes vides
        if (line === "") {
            await new Promise(resolve => setTimeout(resolve, 500));
            return typeWriter(lineIndex + 1, 0);
        }
        
        // Nouvelle ligne
        if (charIndex === 0) {
            currentLineContent = '';
            if (line.startsWith('===')) {
                currentLineContent = '<span style="color: #ff6b35; font-weight: bold;">';
            } else if (line.startsWith('✓')) {
                currentLineContent = '<span style="color: #00ff88;">';
            }
        }
        
        // Ajouter le caractère suivant
        if (charIndex < line.length) {
            currentLineContent += line[charIndex];
            updateDisplay();
            
            // Vitesse de frappe variable
            let speed = 30; // vitesse par défaut
            if (line.startsWith('===')) speed = 50;
            else if (line.startsWith('✓')) speed = 20;
            else if (line.includes('SCAN') || line.includes('EN COURS')) speed = 40;
            
            // Ajouter un délai aléatoire pour un effet plus naturel
            speed += Math.random() * 20;
            
            await new Promise(resolve => setTimeout(resolve, speed));
            return typeWriter(lineIndex, charIndex + 1);
        } 
        // Fin de la ligne
        else {
            if (line.startsWith('===') || line.startsWith('✓')) {
                currentLineContent += '</span>';
                updateDisplay();
            }
            
            // Ajouter la ligne complète au tableau des lignes affichées
            displayedLines.push(currentLineContent);
            currentLineContent = '';
            
            // Limiter le nombre de lignes affichées
            if (displayedLines.length > maxVisibleLines) {
                displayedLines.shift();
            }
            
            // Délai avant la ligne suivante
            let delay = 300; // délai par défaut
            if (line.startsWith('===')) delay = 800;
            else if (line.startsWith('✓')) delay = 100;
            else if (line.includes('SCAN') || line.includes('EN COURS')) delay = 1000;
            
            await new Promise(resolve => setTimeout(resolve, delay));
            return typeWriter(lineIndex + 1, 0);
        }
    }

    // Fonction pour faire disparaître l'overlay d'intro
    function fadeOutIntro() {
        if (!introOverlay) return;
        
        introOverlay.style.transition = 'opacity 2s ease-out';
        introOverlay.style.opacity = '0';
        
        // Après la transition, masquer l'overlay et afficher la carte
        setTimeout(() => {
            introOverlay.style.display = 'none';
            
            // Afficher la carte et le contenu principal
            if (map) map.style.opacity = '1';
            if (output) output.style.opacity = '1';
            
            // Démarrer l'animation principale
            startMainAnimation();
        }, 2000);
    }

    // Fonction pour démarrer l'animation principale
    function startMainAnimation() {
        // Initialiser la carte Leaflet ici si nécessaire
        if (window.L && map) {
            const mapInstance = L.map('mapid').setView([46.603354, 1.888334], 6);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(mapInstance);
        }
        
        // Votre logique d'animation principale ici
        console.log("Animation principale démarrée");
    }

    // Démarrer l'animation après un court délai
    setTimeout(() => {
        if (introOverlay) {
            introOverlay.style.opacity = '1';
            typeWriter();
        }
    }, 500);

    // Gestion du redimensionnement de la fenêtre
    window.addEventListener('resize', () => {
        // Réajuster la taille de la carte si nécessaire
        if (window.L && map) {
            setTimeout(() => {
                if (window.mapInstance) {
                    window.mapInstance.invalidateSize();
                }
            }, 100);
        }
    });
});
