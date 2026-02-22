const express = require('express');
const puppeteer = require('puppeteer-core');
require('dotenv').config();
const { PuppeteerScreenRecorder } = require('puppeteer-screen-recorder');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const showdown = require('showdown');
const morgan = require('morgan');
// --- Google APIs (optional - server starts without them) ---
let genAI = null;
let textToSpeech = null;
let ttsClient = null;

try {
    const { GoogleGenerativeAI } = require("@google/generative-ai");
    if (process.env.GOOGLE_API_KEY) {
        genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
        console.log('✅ Google Generative AI initialized');
    } else {
        console.warn('⚠️  GOOGLE_API_KEY not set - translation/AI features disabled');
    }
} catch (e) {
    console.warn('⚠️  @google/generative-ai not available - AI features disabled');
}

try {
    textToSpeech = require('@google-cloud/text-to-speech');
    // Only create client if GOOGLE_APPLICATION_CREDENTIALS is set
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        ttsClient = new textToSpeech.TextToSpeechClient();
        console.log('✅ Google Text-to-Speech initialized');
    } else {
        console.warn('⚠️  GOOGLE_APPLICATION_CREDENTIALS not set - text-to-speech disabled');
    }
} catch (e) {
    console.warn('⚠️  Google TTS not configured - text-to-speech disabled');
}

const configPath = path.join(__dirname, 'config.jsonc');
const configContent = fs.readFileSync(configPath, 'utf8');
const config = JSON.parse(configContent.replace(/\/\/.*|\/\*[^]*?\*\//g, ''));

const app = express();
app.use(morgan('combined'));
const port = 80;

app.use(express.static('public'));
app.use(express.json());

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

const videosDir = path.join(__dirname, 'videos');
if (!fs.existsSync(videosDir)) {
    console.log('Creating videos directory...');
    fs.mkdirSync(videosDir);
}

const backlogPath = path.join(__dirname, 'backlog', 'videos-backlog.json');
const backlogDir = path.join(__dirname, 'backlog');
if (!fs.existsSync(backlogDir)) {
    console.log('Creating backlog directory...');
    fs.mkdirSync(backlogDir);
}

async function translateText(text, targetLanguage) {
    if (!genAI) {
        console.warn('⚠️  AI not available - returning original text instead of translation');
        return text;
    }
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `Translate the following text to ${targetLanguage} with the same style and tone and without any additional information :

"""${text}"""`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
}

async function generateFilenameFromText(text) {
    if (!genAI) {
        // Fallback: generate filename from first words of text
        let filename = text.substring(0, 50).trim()
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .substring(0, 30);
        return filename || 'video-' + Date.now();
    }
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `Generate a short, descriptive filename (max 5 words, lowercase, no spaces, use hyphens instead of spaces, no special characters, no file extension) for a video based on the following text:

"""${text}"""`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let filename = response.text().trim();
    // Clean up the filename to ensure it's safe for file paths
    filename = filename.replace(/[^a-z0-9\-]+/g, ''); // Remove non-alphanumeric except hyphens
    filename = filename.replace(/\s+/g, '-'); // Replace spaces with hyphens
    filename = filename.toLowerCase();
    return filename;
}

async function getCoordinatesFromTextAI(text) {
    if (!genAI) {
        console.warn('⚠️  AI not available - using default coordinates (Paris)');
        return { lat: 48.8566, lon: 2.3522 };
    }
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Step 1: Extract city name
    const cityPrompt = `From the following text, identify and return only the name of the first significant city mentioned. If no city is mentioned, return "none". Do not include any other text or punctuation.\n\n"""${text}"""`;
    const cityResult = await model.generateContent(cityPrompt);
    const cityName = (await cityResult.response).text().trim();

    if (cityName.toLowerCase() === 'none' || !cityName) {
        console.log('No city found in text by AI.');
        return null;
    }

    console.log(`AI identified city: ${cityName}`);

    // Step 2: Get coordinates for the city
    const coordsPrompt = `What are the latitude and longitude of ${cityName}? Respond only with a JSON object in the format: {"lat": number, "lon": number}. If you cannot find the coordinates, return null.`;
    const coordsResult = await model.generateContent(coordsPrompt);
    let coordsResponse = (await coordsResult.response).text().trim();

    try {
        // Attempt to clean up the JSON response if it contains extra characters
        coordsResponse = coordsResponse.replace(/```json\n|```/g, '').trim();
        const coords = JSON.parse(coordsResponse);
        if (coords && typeof coords.lat === 'number' && typeof coords.lon === 'number') {
            console.log(`AI found coordinates for ${cityName}: Lat ${coords.lat}, Lon ${coords.lon}`);
            return { lat: coords.lat, lon: coords.lon };
        }
    } catch (e) {
        console.error(`Error parsing coordinates for ${cityName}:`, e);
    }

    console.log(`AI could not find valid coordinates for ${cityName}.`);
    return null;
}

async function createVideo(text, lang, baseFilename, lat, lon, zoom, author, style) {
    const videoPath = path.join(videosDir, `${baseFilename}-${lang}.mp4`);
    console.log(`Generating video: ${videoPath}`);

    const browser = await puppeteer.launch({
        executablePath: path.join(__dirname, 'chrome', 'win64-141.0.7371.0', 'chrome-win64', 'chrome.exe'),
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
        ]
    });
    
    const page = await browser.newPage();
    
    // Configuration du recordeur avec des paramètres de qualité améliorés
    const recorder = new PuppeteerScreenRecorder(page, {
        fps: 30,
        videoFrame: {
            width: 1280,
            height: 720
        },
        videoCrf: 25,
        videoCodec: 'libx264',
        videoPreset: 'ultrafast',
        videoBitrate: 1000,
        aspectRatio: '16:9'
    });

    const encodedText = encodeURIComponent(text);
    const latitude = lat || 48.8566;
    const longitude = lon || 2.3522;
    const zoomLevel = zoom || 12;
    const animationStyle = style || 'mw2';

    // Route directly to the correct animation page based on style
    let animationPage;
    if (animationStyle === 'classic') {
        animationPage = 'animation-classic.html';
    } else {
        animationPage = 'animation-mw2.html';
    }

    let animationUrl = `http://localhost:${port}/${animationPage}?text=${encodedText}&lat=${latitude}&lon=${longitude}&zoom=${zoomLevel}`;
    if (author) {
        animationUrl += `&author=${encodeURIComponent(author)}`;
    }

    // Ajouter une classe pour la page d'animation
    await page.evaluateOnNewDocument(() => {
        document.documentElement.classList.add('animation-page');
    });

    await page.goto(animationUrl, {
        waitUntil: 'networkidle0',
        timeout: 60000 // Augmenter le timeout à 60 secondes
    });

    // Attendre que l'animation soit chargée - different selectors per style
    if (animationStyle === 'classic') {
        await page.waitForSelector('#intro-overlay', { visible: true });
    } else {
        // MW2 style: wait for the first phase to be active
        await page.waitForSelector('.phase.active', { visible: true });
    }
    
    // Forcer le fond noir
 
    
    // Définir la vue avec une résolution HD
    await page.setViewport({ 
        width: 1280, 
        height: 720,
        deviceScaleFactor: 1
    });
    
    // Démarrer l'enregistrement
    await recorder.start(videoPath);
    console.log('Enregistrement vidéo démarré...');

    // Calculer le temps d'animation basé sur la longueur du texte
    // Augmenter le temps de base et le temps par caractère
    const baseTime = 30000; // Augmenté à 8 secondes de base
    const timePerChar = 50; // Augmenté à 80ms par caractère
    const animationTime = Math.min(
        Math.max(baseTime, text.length * timePerChar + 3000), // Minimum 8s, +3s de marge
        6000000 // Maximum 60 secondes pour éviter les temps d'attente trop longs
    );
    console.log(`Temps d'animation: ${animationTime}ms pour ${text.length} caractères`);
    
    // Attendre la fin de l'animation
    // Ajouter un délai supplémentaire pour s'assurer que tout est chargé
    await new Promise(resolve => setTimeout(resolve, 2000)); // Attente supplémentaire de 2 secondes
    console.log('Démarrage de l\'enregistrement...');

    // Attendre la fin de l'animation
    await new Promise(resolve => setTimeout(resolve, animationTime));

    // Attendre que l'animation soit terminée - different selectors per style
    try {
        if (animationStyle === 'classic') {
            // Classic: wait for the output text container to have content
            await page.waitForSelector('#output:not(:empty)', { timeout: 10000 });
            console.log('Classic: Contenu détecté dans la sortie, fin de l\'enregistrement...');
        } else {
            // MW2: wait for the end card phase to be visible
            await page.waitForSelector('#phase-end.active', { timeout: 10000 });
            console.log('MW2: End card détecté, fin de l\'enregistrement...');
        }
    } catch (e) {
        console.log('Délai d\'attente dépassé, arrêt de l\'enregistrement...');
    }

    // Arrêter l'enregistrement et fermer le navigateur
    console.log('Arrêt de l\'enregistrement...');
    await recorder.stop();
    await browser.close();
    console.log('Vidéo générée avec succès:', videoPath);

    return videoPath;
}

app.post('/generate-video', async (req, res) => {
    console.log('Received request to generate video...');
    const { text, author, lat, lon, zoom, style } = req.body;
    console.log(`Received author: ${author}, style: ${style || 'mw2'}`);
    if (!text) {
        console.error('Text is required');
        return res.status(400).send('Text is required');
    }

    try {
        const baseFilename = await generateFilenameFromText(text);

        let aiCoords = null;
        if (!lat || !lon) {
            aiCoords = await getCoordinatesFromTextAI(text);
        }

        const languages = config.languages;

        const videoPaths = [];
        for (const lang of languages) {
            const translatedText = await translateText(text, lang.name);
            const videoPath = await createVideo(translatedText, lang.code, baseFilename, lat || (aiCoords ? aiCoords.lat : undefined), lon || (aiCoords ? aiCoords.lon : undefined), zoom, author, style);
            videoPaths.push(videoPath);
        }

        const zipPath = path.join(videosDir, `${baseFilename}.zip`);
        
        // Créer le dossier s'il n'existe pas
        const zipDir = path.dirname(zipPath);
        if (!fs.existsSync(zipDir)) {
            fs.mkdirSync(zipDir, { recursive: true });
        }
        
        // Vérifier que tous les fichiers vidéo existent
        const missingFiles = videoPaths.filter(p => !fs.existsSync(p));
        if (missingFiles.length > 0) {
            console.error('Fichiers manquants:', missingFiles);
            return res.status(500).send('Certains fichiers vidéo sont manquants');
        }
        
        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', {
            zlib: { level: 9 }
        });

        // Gestion des erreurs de l'archive
        archive.on('warning', (err) => {
            if (err.code === 'ENOENT') {
                console.warn('Archive warning:', err);
            } else {
                throw err;
            }
        });

        archive.on('error', (err) => {
            console.error('Archive error:', err);
            if (!res.headersSent) {
                res.status(500).send('Erreur lors de la création de l\'archive');
            }
        });

        output.on('close', () => {
            console.log(`Archive créée avec succès. Taille: ${archive.pointer()} bytes`);
            
            // Vérifier si le fichier existe avant de l'envoyer
            if (fs.existsSync(zipPath) && fs.statSync(zipPath).size > 0) {
                console.log(`Envoi du fichier: ${zipPath}`);
                
                // Définir les en-têtes pour le téléchargement
                res.setHeader('Content-Type', 'application/zip');
                res.setHeader('Content-Disposition', `attachment; filename="${baseFilename}.zip"`);
                
                // Lire et envoyer le fichier en streaming
                const fileStream = fs.createReadStream(zipPath);
                fileStream.pipe(res);
                
                fileStream.on('end', () => {
                    console.log('Fichier envoyé avec succès');
                    // Nettoyer les fichiers temporaires
                    try {
                        videoPaths.forEach(videoPath => {
                            if (fs.existsSync(videoPath)) {
                                //fs.unlinkSync(videoPath);
                                console.log(`Fichier supprimé: ${videoPath}`);
                            }
                        });
                        if (fs.existsSync(zipPath)) {
                            //fs.unlinkSync(zipPath);
                            console.log(`Archive supprimée: ${zipPath}`);
                        }
                    } catch (cleanupError) {
                        console.error('Erreur lors du nettoyage:', cleanupError);
                    }
                });
                
                fileStream.on('error', (streamErr) => {
                    console.error('Erreur lors de l\'envoi du flux:', streamErr);
                    if (!res.headersSent) {
                        res.status(500).send('Erreur lors de l\'envoi du fichier');
                    }
                });
            } else {
                console.error('Le fichier ZIP est vide ou n\'existe pas');
                if (!res.headersSent) {
                    res.status(500).send('Erreur: le fichier ZIP est vide ou n\'a pas pu être créé');
                }
            }
        });

        // Gestion de la fin prématurée de la réponse
        res.on('close', () => {
            if (!res.finished) {
                console.log('La connexion a été fermée par le client avant la fin de l\'envoi');
                output.destroy();
            }
        });

        // Lier le flux de sortie et ajouter les fichiers
        archive.pipe(output);
        
        // Ajouter chaque vidéo à l'archive
        for (const videoPath of videoPaths) {
            if (fs.existsSync(videoPath)) {
                archive.file(videoPath, { name: path.basename(videoPath) });
            } else {
                console.warn(`Le fichier vidéo n'existe pas: ${videoPath}`);
            }
        }
        
        // Finaliser l'archive
        await archive.finalize();

    } catch (error) {
        console.error('Error generating video:', error);
        const errorMsg = error.message || String(error);
        debugLog(`❌ Video generation error: ${errorMsg}`);
        res.status(500).send(`Error generating video: ${errorMsg}`);
    }
});

const savedTextsDir = path.join(__dirname, 'saved_texts');
if (!fs.existsSync(savedTextsDir)) {
    console.log('Creating saved_texts directory...');
    fs.mkdirSync(savedTextsDir);
}

// Functions for backlog management
function loadBacklog() {
    try {
        if (fs.existsSync(backlogPath)) {
            const data = fs.readFileSync(backlogPath, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading backlog:', error);
    }
    return { backlog: [], metadata: { totalItems: 0, completedItems: 0, pendingItems: 0, lastUpdated: new Date().toISOString() } };
}

function saveBacklog(backlogData) {
    try {
        const metadata = {
            totalItems: backlogData.backlog.length,
            completedItems: backlogData.backlog.filter(item => item.status === 'completed').length,
            pendingItems: backlogData.backlog.filter(item => item.status === 'pending').length,
            lastUpdated: new Date().toISOString()
        };
        backlogData.metadata = metadata;
        fs.writeFileSync(backlogPath, JSON.stringify(backlogData, null, 2));
    } catch (error) {
        console.error('Error saving backlog:', error);
    }
}

app.get('/backlog', (req, res) => {
    const backlog = loadBacklog();
    res.json(backlog);
});

app.post('/backlog/add', (req, res) => {
    const { title, description, priority, language, dueDate, scriptContent } = req.body;
    
    if (!title) {
        return res.status(400).json({ message: 'Title is required' });
    }

    const backlog = loadBacklog();
    const newItem = {
        id: Math.max(...backlog.backlog.map(item => item.id), 0) + 1,
        title,
        description: description || '',
        status: 'pending',
        priority: priority || 'medium',
        createdAt: new Date().toISOString(),
        dueDate: dueDate || null,
        scriptContent: scriptContent || null,
        language: language || 'fr'
    };

    backlog.backlog.push(newItem);
    saveBacklog(backlog);
    
    res.status(201).json({ message: 'Video added to backlog', item: newItem });
});

app.post('/backlog/generate/:id', async (req, res) => {
    const { id } = req.params;
    const backlog = loadBacklog();
    const item = backlog.backlog.find(i => i.id === parseInt(id));

    if (!item) {
        return res.status(404).json({ message: 'Backlog item not found' });
    }

    if (!item.scriptContent) {
        return res.status(400).json({ message: 'Script content is required to generate video' });
    }

    try {
        // Update status to in-progress
        item.status = 'in-progress';
        saveBacklog(backlog);

        const baseFilename = await generateFilenameFromText(item.scriptContent);
        let aiCoords = null;
        aiCoords = await getCoordinatesFromTextAI(item.scriptContent);

        const languages = config.languages;
        const videoPaths = [];

        for (const lang of languages) {
            const translatedText = await translateText(item.scriptContent, lang.name);
            const videoPath = await createVideo(translatedText, lang.code, baseFilename, aiCoords?.lat, aiCoords?.lon, undefined, item.title, 'mw2');
            videoPaths.push(videoPath);
        }

        const zipPath = path.join(videosDir, `${baseFilename}.zip`);
        
        if (!fs.existsSync(path.dirname(zipPath))) {
            fs.mkdirSync(path.dirname(zipPath), { recursive: true });
        }

        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', {
            zlib: { level: 9 }
        });

        archive.on('warning', (err) => {
            if (err.code === 'ENOENT') {
                console.warn('Archive warning:', err);
            } else {
                throw err;
            }
        });

        archive.on('error', (err) => {
            console.error('Archive error:', err);
            item.status = 'pending';
            saveBacklog(backlog);
            if (!res.headersSent) {
                res.status(500).json({ message: 'Error creating archive' });
            }
        });

        output.on('close', () => {
            if (fs.existsSync(zipPath) && fs.statSync(zipPath).size > 0) {
                item.status = 'completed';
                saveBacklog(backlog);

                res.setHeader('Content-Type', 'application/zip');
                res.setHeader('Content-Disposition', `attachment; filename="${baseFilename}.zip"`);
                
                const fileStream = fs.createReadStream(zipPath);
                fileStream.pipe(res);
            } else {
                item.status = 'pending';
                saveBacklog(backlog);
                if (!res.headersSent) {
                    res.status(500).json({ message: 'Generated ZIP file is empty' });
                }
            }
        });

        archive.pipe(output);
        for (const videoPath of videoPaths) {
            if (fs.existsSync(videoPath)) {
                archive.file(videoPath, { name: path.basename(videoPath) });
            }
        }
        
        await archive.finalize();

    } catch (error) {
        console.error('Error generating video from backlog:', error);
        item.status = 'pending';
        saveBacklog(backlog);
        res.status(500).json({ message: 'Error generating video' });
    }
});

app.put('/backlog/:id', (req, res) => {
    const { id } = req.params;
    const { title, description, priority, status, dueDate, scriptContent, language } = req.body;
    const backlog = loadBacklog();
    const item = backlog.backlog.find(i => i.id === parseInt(id));

    if (!item) {
        return res.status(404).json({ message: 'Backlog item not found' });
    }

    if (title) item.title = title;
    if (description) item.description = description;
    if (priority) item.priority = priority;
    if (status) item.status = status;
    if (dueDate) item.dueDate = dueDate;
    if (scriptContent) item.scriptContent = scriptContent;
    if (language) item.language = language;

    saveBacklog(backlog);
    res.json({ message: 'Backlog item updated', item });
});

app.delete('/backlog/:id', (req, res) => {
    const { id } = req.params;
    const backlog = loadBacklog();
    const index = backlog.backlog.findIndex(i => i.id === parseInt(id));

    if (index === -1) {
        return res.status(404).json({ message: 'Backlog item not found' });
    }

    const removed = backlog.backlog.splice(index, 1);
    saveBacklog(backlog);
    res.json({ message: 'Backlog item removed', item: removed[0] });
});


app.post('/save-text', (req, res) => {
    const { text } = req.body;
    if (!text) {
        return res.status(400).json({ message: 'Text is required' });
    }

    const now = new Date();
    const dateString = now.toISOString().replace(/:/g, '-').replace(/\..+/, ''); // Creates YYYY-MM-DDTHH-MM-SS
    const fileName = `animation-${dateString}.md`;
    const filePath = path.join(savedTextsDir, fileName);

    fs.writeFile(filePath, text, (err) => {
        if (err) {
            console.error('Error saving text file:', err);
            return res.status(500).json({ message: 'Error saving file.' });
        }
        console.log(`Text saved to ${fileName}`);
        res.status(200).json({ message: `File saved successfully as ${fileName}` });
    });
});

// TTS handler shared between GET and POST
async function handleTTS(text, lang, res) {
    if (!ttsClient) {
        return res.status(503).json({ message: 'Text-to-Speech not configured. Set up Google Cloud credentials.' });
    }

    if (!text) {
        return res.status(400).send('Text is required');
    }

    // Convert markdown to plain text
    const converter = new showdown.Converter();
    const html = converter.makeHtml(text);
    let plainText = html.replace(/<[^>]*>/g, ''); // Remove HTML tags

    // Strip URLs from text (the user doesn't want URLs read aloud)
    plainText = plainText.replace(/https?:\/\/[^\s)>\]]+/g, '');
    plainText = plainText.replace(/www\.[^\s)>\]]+/g, '');
    // Clean up double spaces and trailing punctuation from removed URLs
    plainText = plainText.replace(/\s{2,}/g, ' ').trim();

    // Map language codes to appropriate TTS voices
    const voiceMap = {
        'fr': { languageCode: 'fr-FR', name: 'fr-FR-Neural2-A' },
        'en': { languageCode: 'en-US', name: 'en-US-Neural2-J' },
        'es': { languageCode: 'es-ES', name: 'es-ES-Neural2-A' },
        'de': { languageCode: 'de-DE', name: 'de-DE-Neural2-A' },
        'it': { languageCode: 'it-IT', name: 'it-IT-Neural2-A' },
        'pt': { languageCode: 'pt-BR', name: 'pt-BR-Neural2-A' },
        'ar': { languageCode: 'ar-XA', name: 'ar-XA-Neural2-A' },
        'ja': { languageCode: 'ja-JP', name: 'ja-JP-Neural2-B' },
        'zh': { languageCode: 'cmn-CN', name: 'cmn-CN-Neural2-A' },
        'ru': { languageCode: 'ru-RU', name: 'ru-RU-Neural2-A' },
        'ko': { languageCode: 'ko-KR', name: 'ko-KR-Neural2-A' },
        'hi': { languageCode: 'hi-IN', name: 'hi-IN-Neural2-A' }
    };

    const voiceConfig = voiceMap[lang] || voiceMap['fr'];

    // Google Cloud TTS has a limit of ~5000 bytes per request for text input.
    // For longer texts, we use SSML with proper chunking.
    const MAX_TEXT_LENGTH = 4500;
    let audioChunks = [];

    if (plainText.length <= MAX_TEXT_LENGTH) {
        // Single request
        const request = {
            input: { text: plainText },
            voice: voiceConfig,
            audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0, pitch: -2.0 },
        };

        try {
            const [response] = await ttsClient.synthesizeSpeech(request);
            audioChunks.push(response.audioContent);
        } catch (error) {
            console.error('Error synthesizing speech:', error);
            return res.status(500).send(`Error synthesizing speech: ${error.message}`);
        }
    } else {
        // Split into sentences and batch
        const sentences = plainText.match(/[^.!?]+[.!?]+/g) || [plainText];
        let currentChunk = '';

        for (const sentence of sentences) {
            if ((currentChunk + sentence).length > MAX_TEXT_LENGTH) {
                if (currentChunk.trim()) {
                    try {
                        const request = {
                            input: { text: currentChunk.trim() },
                            voice: voiceConfig,
                            audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0, pitch: -2.0 },
                        };
                        const [response] = await ttsClient.synthesizeSpeech(request);
                        audioChunks.push(response.audioContent);
                    } catch (error) {
                        console.error('Error synthesizing speech chunk:', error);
                    }
                }
                currentChunk = sentence;
            } else {
                currentChunk += sentence;
            }
        }

        // Process remaining text
        if (currentChunk.trim()) {
            try {
                const request = {
                    input: { text: currentChunk.trim() },
                    voice: voiceConfig,
                    audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0, pitch: -2.0 },
                };
                const [response] = await ttsClient.synthesizeSpeech(request);
                audioChunks.push(response.audioContent);
            } catch (error) {
                console.error('Error synthesizing final speech chunk:', error);
            }
        }
    }

    if (audioChunks.length === 0) {
        return res.status(500).send('No audio generated');
    }

    // Concatenate all MP3 chunks
    const combinedAudio = Buffer.concat(audioChunks.map(chunk =>
        Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    ));

    res.set({ 'Content-Type': 'audio/mpeg' });
    res.send(combinedAudio);
}

// GET /tts - for backward compatibility and short texts
app.get('/tts', async (req, res) => {
    const text = req.query.text;
    const lang = req.query.lang || 'fr';
    await handleTTS(text, lang, res);
});

// POST /tts - for longer texts (avoids URL length limits)
app.post('/tts', async (req, res) => {
    const { text, lang } = req.body;
    await handleTTS(text, lang || 'fr', res);
});

// --- Debug logging to file ---
const debugLogPath = path.join(__dirname, 'debug.log');
const debugLog = (msg) => {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] ${msg}\n`;
    fs.appendFileSync(debugLogPath, line);
    console.log(msg);
};

// Clear previous debug log
fs.writeFileSync(debugLogPath, '');
debugLog('🔧 Debug logging started');

// Catch unhandled errors to prevent server crashes
process.on('uncaughtException', (err) => {
    debugLog(`⚠️  Uncaught exception: ${err.message}\n${err.stack}`);
});
process.on('unhandledRejection', (err) => {
    debugLog(`⚠️  Unhandled rejection: ${err?.message || err}\n${err?.stack || ''}`);
});
process.on('exit', (code) => {
    fs.appendFileSync(debugLogPath, `[${new Date().toISOString()}] 🛑 Process exiting with code: ${code}\n`);
});
process.on('SIGTERM', () => {debugLog('🛑 Received SIGTERM'); process.exit(1);});
process.on('SIGINT', () => {debugLog('🛑 Received SIGINT'); process.exit(1);});

const server = app.listen(port, () => {
    debugLog(`✅ Server listening at http://localhost:${port}`);
    debugLog(`✅ Server is keeping process alive: ${!server.unref}`);
});

server.on('error', (err) => {
    debugLog(`❌ Server error: ${err.message}`);
});

server.on('close', () => {
    debugLog('🛑 Server closed');
});

debugLog(`✅ Event loop should be active. PID: ${process.pid}`);