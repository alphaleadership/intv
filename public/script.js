/**
 * Military Briefing Generator - Core Script
 * Handles UI interactions, video generation, and military system integration
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Military System Integration
  const sys = window.militarySystem;
  
  // UI Elements
  const textInput = document.getElementById('text-input');
  const authorInput = document.getElementById('author-input');
  const generateBtn = document.getElementById('generate-btn');
  const downloadBtn = document.getElementById('download-btn');
  const latInput = document.getElementById('lat-input');
  const lonInput = document.getElementById('lon-input');
  const zoomInput = document.getElementById('zoom-input');
  
  // Audio UI Elements
  const volumeSlider = document.getElementById('volume-slider');
  const muteBtn = document.getElementById('mute-btn');
  const testAudioBtn = document.getElementById('test-audio-btn');
  const audioStatus = document.getElementById('audio-status');

  // Unified Theme Initialization
  const initTheme = () => {
    document.body.classList.add('military-theme-loaded');
    if (sys && sys.audio) {
      sys.audio.play('click', { volume: 0.3 });
    }
  };

  document.fonts.ready.then(initTheme);
  setTimeout(initTheme, 1000); // Fallback

  // Audio Control Logic
  if (volumeSlider) {
    volumeSlider.addEventListener('input', (e) => {
      const vol = e.target.value / 100;
      if (sys && sys.audio) {
        sys.audio.setVolume(vol);
      }
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      if (sys && sys.audio) {
        const enabled = sys.audio.toggle();
        muteBtn.textContent = enabled ? 'MUTE' : 'UNMUTE';
        audioStatus.textContent = enabled ? 'ENABLED' : 'MUTED';
        audioStatus.style.color = enabled ? 'var(--military-success)' : 'var(--military-error)';
      }
    });
  }

  if (testAudioBtn) {
    testAudioBtn.addEventListener('click', () => {
      if (sys && sys.audio) {
        sys.audio.play('success');
        sys.showNotification('AUDIO TEST SUCCESSFUL', 'success');
      }
    });
  }

  // Generate Animation Logic
  if (generateBtn) {
    generateBtn.addEventListener('click', () => {
      const text = textInput.value;
      const author = authorInput ? authorInput.value : '';
      const lat = latInput.value;
      const lon = lonInput.value;
      const zoom = zoomInput.value;

      if (text) {
        if (sys && sys.audio) sys.audio.play('click');
        
        const encodedText = encodeURIComponent(text);
        const encodedAuthor = encodeURIComponent(author);
        const selectedStyle = document.getElementById('style-select')?.value || 'mw2';
        let url = `animation.html?text=${encodedText}&author=${encodedAuthor}&style=${selectedStyle}`;
        if (lat) url += `&lat=${lat}`;
        if (lon) url += `&lon=${lon}`;
        if (zoom) url += `&zoom=${zoom}`;
        window.open(url, '_blank');
      } else {
        if (sys) sys.showNotification('PLEASE ENTER BRIEFING TEXT', 'error');
        else alert('Please enter text for the animation.');
      }
    });
  }

  // Download Video Logic
  if (downloadBtn) {
    downloadBtn.addEventListener('click', async () => {
      const text = textInput.value;
      const author = authorInput ? authorInput.value : '';
      const lat = latInput.value;
      const lon = lonInput.value;
      const zoom = zoomInput.value;

      if (!text) {
        if (sys) sys.showNotification('PLEASE ENTER TEXT BEFORE GENERATING', 'warning');
        else alert('Please enter text before generating the video.');
        return;
      }

      downloadBtn.disabled = true;
      const originalText = downloadBtn.innerHTML;
      downloadBtn.innerHTML = '<span class="military-loading-dots">GENERATING...</span>';

      if (sys && sys.audio) sys.audio.play('warning');

      try {
        const response = await fetch('/generate-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, author, lat, lon, zoom, style: document.getElementById('style-select')?.value || 'mw2' }),
        });

        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          const timestamp = Math.floor(Date.now() / 1000);
          a.download = `briefing-${timestamp}.zip`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          
          if (sys) {
            sys.showNotification('VIDEO GENERATION SUCCESSFUL', 'success');
            if (sys.audio) sys.audio.play('success');
          }
        } else {
          const errorText = await response.text();
          if (sys) sys.showNotification(`ERROR: ${errorText}`, 'error');
          else alert(`Error generating video: ${errorText}`);
        }
      } catch (error) {
        console.error('Error:', error);
        if (sys) sys.showNotification('CRITICAL SYSTEM ERROR', 'error');
        else alert('An error occurred while generating the video.');
      } finally {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = originalText;
      }
    });
  }

  // Update Footer Timestamp
  const updateTimestamp = () => {
    const footerTimestamp = document.getElementById('footer-timestamp');
    if (footerTimestamp) {
      const now = new Date();
      footerTimestamp.textContent = now.toISOString().replace('T', ' ').substring(0, 19) + 'Z';
    }
  };
  
  updateTimestamp();
  setInterval(updateTimestamp, 1000);

  console.log('Military Briefing System UI initialized');
});