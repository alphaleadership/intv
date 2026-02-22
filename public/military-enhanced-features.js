/**
 * Military C2 Command Center - Enhanced Features
 * Command palette, keyboard shortcuts, notifications, mission timeline, night vision, status dashboard, and briefing templates
 */

// ============================================================================
// MILITARY NOTIFICATION SYSTEM
// ============================================================================

class MilitaryNotificationSystem {
  constructor() {
    this.notifications = [];
    this.maxVisible = 5;
    this.notificationId = 0;
    this.initializeContainer();
  }

  initializeContainer() {
    let container = document.getElementById('military-notification-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'military-notification-container';
      container.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 400px;
        pointer-events: none;
      `;
      document.body.appendChild(container);
    }
  }

  showNotification(message, type = 'info', options = {}) {
    const id = this.notificationId++;
    const {
      duration = type === 'critical' ? 0 : 5000,
      actionButtons = [],
      autoClose = type !== 'critical'
    } = options;

    const notification = {
      id,
      message,
      type,
      duration,
      actionButtons,
      autoClose,
      element: null
    };

    // Create notification element
    const element = document.createElement('div');
    element.className = `military-notification-toast military-notification-${type}`;
    element.style.cssText = `
      animation: slideInNotification 0.3s ease-out;
      pointer-events: auto;
      padding: 16px;
      border-radius: 4px;
      border-left: 4px solid;
      font-family: 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.5;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      min-height: 60px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    `;

    // Set colors based on type
    const colorMap = {
      info: { bg: 'rgba(0, 127, 255, 0.1)', border: '#007fff', text: '#007fff' },
      success: { bg: 'rgba(0, 255, 65, 0.1)', border: '#00ff41', text: '#00ff41' },
      warning: { bg: 'rgba(255, 107, 53, 0.15)', border: '#ff6b35', text: '#ff6b35' },
      error: { bg: 'rgba(255, 50, 50, 0.1)', border: '#ff3232', text: '#ff3232' },
      critical: { bg: 'rgba(255, 20, 20, 0.15)', border: '#ff1414', text: '#ff1414' }
    };

    const colors = colorMap[type] || colorMap.info;
    element.style.backgroundColor = colors.bg;
    element.style.borderLeftColor = colors.border;
    element.style.color = colors.text;

    // Message container
    const messageContainer = document.createElement('div');
    messageContainer.style.cssText = 'flex: 1;';

    const messageText = document.createElement('div');
    messageText.style.cssText = 'margin-bottom: 8px;';
    messageText.textContent = message;
    messageContainer.appendChild(messageText);

    // Action buttons
    if (actionButtons.length > 0) {
      const buttonsContainer = document.createElement('div');
      buttonsContainer.style.cssText = 'display: flex; gap: 8px; margin-top: 8px;';

      actionButtons.forEach(btn => {
        const button = document.createElement('button');
        button.textContent = btn.label;
        button.style.cssText = `
          padding: 4px 12px;
          background: rgba(0, 255, 65, 0.2);
          border: 1px solid rgba(0, 255, 65, 0.5);
          color: #00ff41;
          border-radius: 3px;
          cursor: pointer;
          font-family: 'Courier New', monospace;
          font-size: 12px;
          transition: all 0.2s;
        `;
        button.onmouseover = () => {
          button.style.background = 'rgba(0, 255, 65, 0.3)';
          button.style.boxShadow = '0 0 8px rgba(0, 255, 65, 0.4)';
        };
        button.onmouseout = () => {
          button.style.background = 'rgba(0, 255, 65, 0.2)';
          button.style.boxShadow = 'none';
        };
        button.onclick = () => {
          btn.callback();
          this.removeNotification(id);
        };
        buttonsContainer.appendChild(button);
      });
      messageContainer.appendChild(buttonsContainer);
    }

    element.appendChild(messageContainer);

    // Close button for critical notifications
    if (type === 'critical') {
      const closeBtn = document.createElement('button');
      closeBtn.textContent = '✕';
      closeBtn.style.cssText = `
        background: none;
        border: none;
        color: #ff1414;
        font-size: 18px;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: all 0.2s;
      `;
      closeBtn.onmouseover = () => {
        closeBtn.style.textShadow = '0 0 10px #ff1414';
      };
      closeBtn.onmouseout = () => {
        closeBtn.style.textShadow = 'none';
      };
      closeBtn.onclick = () => this.removeNotification(id);
      element.appendChild(closeBtn);
    }

    // Progress bar for auto-dismiss
    if (autoClose && duration > 0) {
      const progressBar = document.createElement('div');
      progressBar.style.cssText = `
        position: absolute;
        bottom: 0;
        left: 0;
        height: 2px;
        background: ${colors.border};
        border-radius: 0 0 4px 0;
        animation: notificationProgress ${duration}ms linear forwards;
      `;
      element.appendChild(progressBar);
    }

    notification.element = element;
    this.notifications.push(notification);

    const container = document.getElementById('military-notification-container');
    container.appendChild(element);

    // Limit visible notifications
    while (this.notifications.length > this.maxVisible) {
      const old = this.notifications.shift();
      if (old.element && old.element.parentNode) {
        old.element.remove();
      }
    }

    // Auto dismiss
    if (autoClose && duration > 0) {
      setTimeout(() => this.removeNotification(id), duration);
    }

    return id;
  }

  removeNotification(id) {
    const index = this.notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      const notification = this.notifications[index];
      if (notification.element && notification.element.parentNode) {
        notification.element.style.animation = 'slideOutNotification 0.3s ease-in forwards';
        setTimeout(() => {
          if (notification.element && notification.element.parentNode) {
            notification.element.remove();
          }
          this.notifications.splice(index, 1);
        }, 300);
      } else {
        this.notifications.splice(index, 1);
      }
    }
  }

  clearAll() {
    const container = document.getElementById('military-notification-container');
    if (container) {
      container.innerHTML = '';
    }
    this.notifications = [];
  }
}

// ============================================================================
// MISSION TIMELINE COMPONENT
// ============================================================================

class MissionTimeline {
  constructor() {
    this.events = [];
    this.activeEventId = null;
    this.visible = true;
    this.initialize();
    this.populateSampleEvents();
  }

  initialize() {
    // Create timeline panel
    let panel = document.getElementById('mission-timeline-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'mission-timeline-panel';
      panel.style.cssText = `
        position: fixed;
        right: 20px;
        bottom: 60px;
        width: 280px;
        max-height: 400px;
        background: rgba(10, 15, 10, 0.95);
        border: 2px solid #ff6b35;
        border-radius: 4px;
        z-index: 999;
        overflow-y: auto;
        box-shadow: 0 0 20px rgba(255, 107, 53, 0.3);
        font-family: 'Courier New', monospace;
        display: none;
      `;

      const header = document.createElement('div');
      header.style.cssText = `
        padding: 12px;
        border-bottom: 1px solid #ff6b35;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: rgba(255, 107, 53, 0.1);
      `;

      const title = document.createElement('div');
      title.textContent = 'MISSION TIMELINE';
      title.style.cssText = 'color: #ff6b35; font-weight: bold; font-size: 12px;';
      header.appendChild(title);

      const toggleBtn = document.createElement('button');
      toggleBtn.textContent = '−';
      toggleBtn.style.cssText = `
        background: none;
        border: 1px solid #ff6b35;
        color: #ff6b35;
        cursor: pointer;
        width: 24px;
        height: 24px;
        border-radius: 2px;
        font-size: 16px;
        transition: all 0.2s;
      `;
      toggleBtn.onmouseover = () => {
        toggleBtn.style.boxShadow = '0 0 8px rgba(255, 107, 53, 0.5)';
      };
      toggleBtn.onmouseout = () => {
        toggleBtn.style.boxShadow = 'none';
      };
      toggleBtn.onclick = () => this.toggleVisibility();
      header.appendChild(toggleBtn);

      panel.appendChild(header);

      const content = document.createElement('div');
      content.id = 'mission-timeline-content';
      content.style.cssText = 'padding: 12px;';
      panel.appendChild(content);

      document.body.appendChild(panel);
    }
  }

  populateSampleEvents() {
    this.addEvent({
      type: 'SYSTEM BOOT',
      timestamp: new Date(Date.now() - 3600000),
      description: 'System initialization complete',
      status: 'completed'
    });

    this.addEvent({
      type: 'MISSION BRIEFING',
      timestamp: new Date(Date.now() - 1800000),
      description: 'Briefing received and acknowledged',
      status: 'active'
    });

    this.addEvent({
      type: 'DATA ACQUISITION',
      timestamp: new Date(),
      description: 'Collecting mission data',
      status: 'pending'
    });

    this.addEvent({
      type: 'ANALYSIS PHASE',
      timestamp: new Date(),
      description: 'Processing and analyzing data',
      status: 'pending'
    });

    this.addEvent({
      type: 'REPORT GENERATION',
      timestamp: new Date(),
      description: 'Generating mission report',
      status: 'pending'
    });

    this.addEvent({
      type: 'MISSION COMPLETE',
      timestamp: new Date(),
      description: 'Mission objectives achieved',
      status: 'pending'
    });

    this.setActiveEvent(1);
  }

  addEvent(eventData) {
    const id = this.events.length;
    const event = {
      id,
      type: eventData.type,
      timestamp: eventData.timestamp,
      description: eventData.description,
      status: eventData.status || 'pending'
    };
    this.events.push(event);
    this.render();
  }

  completeEvent(id) {
    const event = this.events.find(e => e.id === id);
    if (event) {
      event.status = 'completed';
      this.render();
    }
  }

  setActiveEvent(id) {
    this.activeEventId = id;
    this.events.forEach(e => {
      if (e.id === id) {
        e.status = 'active';
      } else if (e.status === 'active') {
        e.status = 'pending';
      }
    });
    this.render();
  }

  toggleVisibility() {
    const panel = document.getElementById('mission-timeline-panel');
    const content = document.getElementById('mission-timeline-content');
    const header = panel.querySelector('div:first-child');
    const toggleBtn = header.querySelector('button');

    this.visible = !this.visible;

    if (this.visible) {
      content.style.display = 'block';
      toggleBtn.textContent = '−';
      panel.style.maxHeight = '500px';
    } else {
      content.style.display = 'none';
      toggleBtn.textContent = '+';
      panel.style.maxHeight = '40px';
    }
  }

  render() {
    const content = document.getElementById('mission-timeline-content');
    if (!content) return;

    content.innerHTML = '';

    this.events.forEach(event => {
      const eventEl = document.createElement('div');
      eventEl.className = 'timeline-event';
      eventEl.style.cssText = `
        margin-bottom: 12px;
        padding: 12px;
        border-left: 3px solid;
        border-radius: 2px;
        cursor: pointer;
        transition: all 0.2s;
        background: rgba(255, 255, 255, 0.02);
      `;

      // Status color
      let statusColor = '#555';
      let statusText = 'PENDING';
      if (event.status === 'completed') {
        statusColor = '#00ff41';
        statusText = '✓ COMPLETED';
      } else if (event.status === 'active') {
        statusColor = '#ff6b35';
        statusText = '► ACTIVE';
      }

      eventEl.style.borderLeftColor = statusColor;

      eventEl.onmouseover = () => {
        eventEl.style.background = 'rgba(255, 107, 53, 0.1)';
        eventEl.style.transform = 'translateX(4px)';
      };
      eventEl.onmouseout = () => {
        eventEl.style.background = 'rgba(255, 255, 255, 0.02)';
        eventEl.style.transform = 'translateX(0)';
      };
      eventEl.onclick = () => this.setActiveEvent(event.id);

      const typeDiv = document.createElement('div');
      typeDiv.style.cssText = 'font-weight: bold; color: #00ff41; font-size: 11px; margin-bottom: 4px;';
      typeDiv.textContent = event.type;
      eventEl.appendChild(typeDiv);

      const statusDiv = document.createElement('div');
      statusDiv.style.cssText = `color: ${statusColor}; font-size: 10px; margin-bottom: 4px;`;
      statusDiv.textContent = statusText;
      eventEl.appendChild(statusDiv);

      const descDiv = document.createElement('div');
      descDiv.style.cssText = 'color: #aaa; font-size: 11px; margin-bottom: 4px;';
      descDiv.textContent = event.description;
      eventEl.appendChild(descDiv);

      const timeDiv = document.createElement('div');
      timeDiv.style.cssText = 'color: #666; font-size: 9px;';
      timeDiv.textContent = event.timestamp.toLocaleTimeString();
      eventEl.appendChild(timeDiv);

      content.appendChild(eventEl);
    });
  }
}

// ============================================================================
// MILITARY STATUS DASHBOARD
// ============================================================================

class MilitaryStatusDashboard {
  constructor() {
    this.cpuHistory = [45, 48, 50, 47, 52, 55, 58, 60, 62, 65, 63, 61, 59, 57, 55, 53, 51, 49, 47, 45];
    this.memoryHistory = [62, 61, 63, 65, 67, 68, 69, 70, 71, 70, 69, 68, 67, 66, 65, 64, 63, 62, 61, 62];
    this.networkHistory = [23, 25, 28, 30, 35, 40, 38, 35, 32, 30, 28, 25, 23, 20, 18, 20, 22, 24, 26, 28];
    this.bootTime = new Date(Date.now() - 7200000);
    this.updateInterval = null;
    this.initialize();
  }

  initialize() {
    let statusPanel = document.querySelector('.military-status-panel-floating');
    if (!statusPanel) {
      statusPanel = document.createElement('div');
      statusPanel.className = 'military-status-panel-floating';
      statusPanel.style.cssText = `
        position: fixed;
        bottom: 60px;
        left: 20px;
        background: rgba(10, 15, 10, 0.95);
        border: 2px solid #00ff41;
        border-radius: 4px;
        padding: 16px;
        font-family: 'Courier New', monospace;
        font-size: 12px;
        color: #00ff41;
        min-width: 280px;
        max-width: 300px;
        z-index: 998;
        box-shadow: 0 0 20px rgba(0, 255, 65, 0.2);
        display: none;
      `;
      document.body.appendChild(statusPanel);
    }

    this.statusPanel = statusPanel;
    // Don't render or start updates yet - panel starts hidden.
    // Updates will be started when the user toggles the panel ON.
    // this.render();
    // this.startUpdates();
  }

  startUpdates() {
    this.updateInterval = setInterval(() => {
      // Simulate data changes
      this.cpuHistory.shift();
      this.cpuHistory.push(Math.random() * 70 + 20);

      this.memoryHistory.shift();
      this.memoryHistory.push(Math.random() * 40 + 50);

      this.networkHistory.shift();
      this.networkHistory.push(Math.random() * 50 + 10);

      this.render();
    }, 2000);
  }

  getColor(value) {
    if (value < 60) return '#00ff41';
    if (value < 80) return '#ff6b35';
    return '#ff3232';
  }

  drawSparkline(values, width = 60, height = 20) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Clear
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, width, height);

    // Draw line
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = maxVal - minVal || 1;

    ctx.strokeStyle = '#00ff41';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    values.forEach((val, i) => {
      const x = (i / (values.length - 1)) * width;
      const normalized = (val - minVal) / range;
      const y = height - normalized * height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();

    return canvas;
  }

  getUptime() {
    const diff = Date.now() - this.bootTime.getTime();
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  }

  render() {
    const cpuValue = this.cpuHistory[this.cpuHistory.length - 1];
    const memValue = this.memoryHistory[this.memoryHistory.length - 1];
    const netValue = this.networkHistory[this.networkHistory.length - 1];

    const html = `
      <div style="margin-bottom: 12px; text-align: center;">
        <div style="font-weight: bold; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #00ff41; margin-bottom: 8px;">
          SYSTEM STATUS
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span>CPU USAGE</span>
          <span style="color: ${this.getColor(cpuValue)};">${cpuValue.toFixed(1)}%</span>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <div style="flex: 1; height: 8px; background: rgba(0, 255, 65, 0.2); border-radius: 2px; overflow: hidden;">
            <div style="width: ${cpuValue}%; height: 100%; background: ${this.getColor(cpuValue)}; transition: width 0.2s;"></div>
          </div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span>MEMORY</span>
          <span style="color: ${this.getColor(memValue)};">${memValue.toFixed(1)}%</span>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <div style="flex: 1; height: 8px; background: rgba(0, 255, 65, 0.2); border-radius: 2px; overflow: hidden;">
            <div style="width: ${memValue}%; height: 100%; background: ${this.getColor(memValue)}; transition: width 0.2s;"></div>
          </div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span>NETWORK</span>
          <span style="color: ${this.getColor(netValue * 2)};">${netValue.toFixed(1)} Mbps</span>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <div style="flex: 1; height: 8px; background: rgba(0, 255, 65, 0.2); border-radius: 2px; overflow: hidden;">
            <div style="width: ${(netValue / 50) * 100}%; height: 100%; background: ${this.getColor(netValue * 2)}; transition: width 0.2s;"></div>
          </div>
        </div>
      </div>

      <div style="padding-top: 12px; border-top: 1px solid rgba(0, 255, 65, 0.3); margin-top: 12px;">
        <div style="font-size: 10px; color: #666;">
          UPTIME: ${this.getUptime()}
        </div>
      </div>
    `;

    this.statusPanel.innerHTML = html;
  }
}

// ============================================================================
// MILITARY BRIEFING TEMPLATES
// ============================================================================

class MilitaryBriefingTemplates {
  static templates = {
    SITREP: {
      name: 'SITREP',
      header: '[SITUATION REPORT]',
      format: (text) => {
        const dtg = new Date().toISOString().replace(/[-:]/g, '').slice(0, 14) + 'Z';
        return `CLASSIFICATION: UNCLASSIFIED//FOR OFFICIAL USE ONLY
DATE-TIME GROUP: ${dtg}
FROM: COMMAND CENTER
SUBJECT: SITUATION REPORT

${text}

DISTRIBUTION: ALL CLEARED PERSONNEL
END OF REPORT`;
      }
    },
    OPORD: {
      name: 'OPORD',
      header: '[OPERATIONAL ORDER]',
      format: (text) => {
        const dtg = new Date().toISOString().replace(/[-:]/g, '').slice(0, 14) + 'Z';
        return `CLASSIFICATION: SECRET
DATE-TIME GROUP: ${dtg}
FROM: COMMAND CENTER
SUBJECT: OPERATIONAL ORDER

SITUATION:
${text}

MISSION:
Execute operation as directed.

EXECUTION:
Proceed with the operation utilizing all assigned resources.

LOGISTICS:
All logistical support has been coordinated.

COMMAND AND SIGNAL:
Maintain communications protocol throughout operation.

DISTRIBUTION: COMMANDERS EYES ONLY
END OF OPORD`;
      }
    },
    FRAGO: {
      name: 'FRAGO',
      header: '[FRAGMENTARY ORDER]',
      format: (text) => {
        const dtg = new Date().toISOString().replace(/[-:]/g, '').slice(0, 14) + 'Z';
        return `CLASSIFICATION: TOP SECRET//SENSITIVE COMPARTMENTED INFORMATION
DATE-TIME GROUP: ${dtg}
FROM: COMMAND CENTER
SUBJECT: FRAGMENTARY ORDER

CHANGES TO PREVIOUS ORDERS:
${text}

EFFECTIVE IMMEDIATELY.

DISTRIBUTION: TOP SECRET CLEARANCE REQUIRED
END OF FRAGO`;
      }
    }
  };

  static formatAsBriefing(text, templateType = 'SITREP') {
    const template = this.templates[templateType];
    if (!template) return text;
    return template.format(text);
  }

  static applyTemplateToInput(templateType = 'SITREP') {
    const input = document.getElementById('text-input');
    if (!input) return;

    const currentText = input.value;
    if (!currentText.trim()) {
      window.militaryEnhanced?.notificationSystem.showNotification(
        'Input field is empty. Please enter text first.',
        'warning'
      );
      return;
    }

    const formatted = this.formatAsBriefing(currentText, templateType);
    input.value = formatted;

    window.militaryEnhanced?.notificationSystem.showNotification(
      `Applied ${templateType} template to input`,
      'success'
    );
  }
}

// ============================================================================
// COMMAND PALETTE
// ============================================================================

class CommandPalette {
  constructor(notificationSystem) {
    this.notificationSystem = notificationSystem;
    this.visible = false;
    this.selectedIndex = 0;
    this.searchQuery = '';

    this.commands = [
      {
        name: 'Generate Video',
        description: 'Generate video from current input',
        shortcut: 'Ctrl+G',
        callback: () => this.executeGenerate()
      },
      {
        name: 'Download Video',
        description: 'Download the generated video',
        shortcut: 'Ctrl+D',
        callback: () => this.executeDownload()
      },
      {
        name: 'Toggle Night Vision',
        description: 'Enable/disable night vision mode',
        shortcut: 'Ctrl+N',
        callback: () => this.executeNightVision()
      },
      {
        name: 'Toggle HUD',
        description: 'Show/hide HUD elements',
        shortcut: 'Ctrl+H',
        callback: () => this.executeToggleHUD()
      },
      {
        name: 'Toggle Grid',
        description: 'Show/hide tactical grid overlay',
        shortcut: 'Ctrl+Shift+G',
        callback: () => this.executeToggleGrid()
      },
      {
        name: 'Set Classification UNCLASSIFIED',
        description: 'Set document classification to UNCLASSIFIED',
        shortcut: 'Alt+1',
        callback: () => this.setClassification('UNCLASSIFIED')
      },
      {
        name: 'Set Classification SECRET',
        description: 'Set document classification to SECRET',
        shortcut: 'Alt+2',
        callback: () => this.setClassification('SECRET')
      },
      {
        name: 'Set Classification TOP SECRET',
        description: 'Set document classification to TOP SECRET',
        shortcut: 'Alt+3',
        callback: () => this.setClassification('TOP SECRET')
      },
      {
        name: 'Clear Input',
        description: 'Clear all input fields',
        shortcut: 'Ctrl+L',
        callback: () => this.executeClearInput()
      },
      {
        name: 'Toggle Audio',
        description: 'Mute/unmute audio feedback',
        shortcut: 'Ctrl+M',
        callback: () => this.executeToggleAudio()
      },
      {
        name: 'Full Screen Radar',
        description: 'Display full screen radar view',
        shortcut: 'Ctrl+R',
        callback: () => this.executeFullScreenRadar()
      },
      {
        name: 'Trigger Glitch',
        description: 'Activate glitch visual effect',
        shortcut: 'Ctrl+E',
        callback: () => this.executeTriggerGlitch()
      },
      {
        name: 'Apply SITREP Template',
        description: 'Format input as SITREP',
        shortcut: 'Ctrl+Alt+S',
        callback: () => this.applyTemplate('SITREP')
      },
      {
        name: 'Apply OPORD Template',
        description: 'Format input as OPORD',
        shortcut: 'Ctrl+Alt+O',
        callback: () => this.applyTemplate('OPORD')
      },
      {
        name: 'Apply FRAGO Template',
        description: 'Format input as FRAGO',
        shortcut: 'Ctrl+Alt+F',
        callback: () => this.applyTemplate('FRAGO')
      },
      {
        name: 'Show Keyboard Shortcuts',
        description: 'Display all available shortcuts',
        shortcut: 'F1',
        callback: () => this.showShortcutsModal()
      }
    ];

    this.initialize();
  }

  initialize() {
    // Create modal container
    const modal = document.createElement('div');
    modal.id = 'command-palette-modal';
    modal.className = 'command-palette-overlay';
    modal.style.display = 'none';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      z-index: 9999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 100px;
    `;

    modal.onclick = (e) => {
      if (e.target === modal) this.close();
    };

    const palette = document.createElement('div');
    palette.className = 'command-palette';
    palette.style.cssText = `
      width: 90%;
      max-width: 600px;
      background: rgba(10, 15, 10, 0.98);
      border: 2px solid #ff6b35;
      border-radius: 4px;
      box-shadow: 0 0 40px rgba(255, 107, 53, 0.5), 0 0 80px rgba(0, 0, 0, 0.8);
      overflow: hidden;
      font-family: 'Courier New', monospace;
    `;

    const input = document.createElement('input');
    input.id = 'command-palette-search';
    input.type = 'text';
    input.placeholder = 'Type to search commands...';
    input.style.cssText = `
      width: 100%;
      padding: 16px;
      background: rgba(0, 0, 0, 0.5);
      border: none;
      border-bottom: 1px solid #ff6b35;
      color: #00ff41;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      outline: none;
      box-sizing: border-box;
    `;

    input.onfocus = () => {
      input.style.boxShadow = 'inset 0 0 10px rgba(255, 107, 53, 0.3)';
    };
    input.onblur = () => {
      input.style.boxShadow = 'none';
    };

    input.oninput = (e) => {
      this.searchQuery = e.target.value;
      this.selectedIndex = 0;
      this.renderResults();
    };

    input.onkeydown = (e) => this.handleInputKeydown(e);

    palette.appendChild(input);

    const results = document.createElement('div');
    results.id = 'command-palette-results';
    results.className = 'command-palette-results';
    results.style.cssText = `
      max-height: 400px;
      overflow-y: auto;
      padding: 8px;
    `;

    palette.appendChild(results);

    modal.appendChild(palette);
    document.body.appendChild(modal);

    this.modal = modal;
    this.palette = palette;
    this.input = input;
    this.results = results;
  }

  open() {
    this.visible = true;
    this.modal.style.display = 'flex';
    this.searchQuery = '';
    this.selectedIndex = 0;
    this.input.value = '';
    this.renderResults();
    setTimeout(() => this.input.focus(), 100);
  }

  close() {
    this.visible = false;
    this.modal.style.display = 'none';
  }

  getFilteredCommands() {
    if (!this.searchQuery.trim()) {
      return this.commands;
    }

    const query = this.searchQuery.toLowerCase();
    return this.commands.filter(cmd => {
      const name = cmd.name.toLowerCase();
      const desc = cmd.description.toLowerCase();
      return this.fuzzyMatch(query, name) || this.fuzzyMatch(query, desc);
    });
  }

  fuzzyMatch(query, text) {
    let queryIdx = 0;
    let textIdx = 0;

    while (queryIdx < query.length && textIdx < text.length) {
      if (query[queryIdx] === text[textIdx]) {
        queryIdx++;
      }
      textIdx++;
    }

    return queryIdx === query.length;
  }

  renderResults() {
    const filtered = this.getFilteredCommands();
    this.results.innerHTML = '';

    if (filtered.length === 0) {
      const noResults = document.createElement('div');
      noResults.style.cssText = `
        padding: 16px;
        text-align: center;
        color: #666;
        font-size: 12px;
      `;
      noResults.textContent = 'No commands found';
      this.results.appendChild(noResults);
      return;
    }

    filtered.forEach((cmd, index) => {
      const item = document.createElement('div');
      item.className = 'command-palette-item';
      item.style.cssText = `
        padding: 12px;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-radius: 2px;
        margin-bottom: 4px;
        background: ${index === this.selectedIndex ? 'rgba(255, 107, 53, 0.3)' : 'rgba(255, 255, 255, 0.02)'};
        color: ${index === this.selectedIndex ? '#ff6b35' : '#aaa'};
        transition: all 0.2s;
      `;

      const left = document.createElement('div');
      left.style.cssText = 'flex: 1;';

      const name = document.createElement('div');
      name.style.cssText = 'font-weight: bold; color: #00ff41; margin-bottom: 4px;';
      name.textContent = cmd.name;
      left.appendChild(name);

      const desc = document.createElement('div');
      desc.style.cssText = 'font-size: 11px; color: #666;';
      desc.textContent = cmd.description;
      left.appendChild(desc);

      item.appendChild(left);

      const shortcut = document.createElement('div');
      shortcut.className = 'command-palette-shortcut';
      shortcut.style.cssText = `
        background: rgba(0, 255, 65, 0.2);
        border: 1px solid rgba(0, 255, 65, 0.3);
        color: #00ff41;
        padding: 4px 8px;
        border-radius: 2px;
        font-size: 10px;
        margin-left: 12px;
        white-space: nowrap;
      `;
      shortcut.textContent = cmd.shortcut;
      item.appendChild(shortcut);

      item.onmouseover = () => {
        this.selectedIndex = index;
        this.renderResults();
      };

      item.onclick = () => {
        cmd.callback();
        this.close();
      };

      this.results.appendChild(item);
    });
  }

  handleInputKeydown(e) {
    const filtered = this.getFilteredCommands();

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.selectedIndex = Math.min(this.selectedIndex + 1, filtered.length - 1);
        this.renderResults();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
        this.renderResults();
        break;
      case 'Enter':
        e.preventDefault();
        if (filtered[this.selectedIndex]) {
          filtered[this.selectedIndex].callback();
          this.close();
        }
        break;
      case 'Escape':
        e.preventDefault();
        this.close();
        break;
    }
  }

  // Command implementations
  executeGenerate() {
    const btn = document.getElementById('generate-btn');
    if (btn) {
      btn.click();
      this.notificationSystem.showNotification('Video generation started', 'info');
    }
  }

  executeDownload() {
    const btn = document.getElementById('download-btn');
    if (btn) {
      btn.click();
      this.notificationSystem.showNotification('Download initiated', 'info');
    }
  }

  executeNightVision() {
    document.body.classList.toggle('night-vision-mode');
    const isEnabled = document.body.classList.contains('night-vision-mode');
    this.notificationSystem.showNotification(
      `Night vision ${isEnabled ? 'enabled' : 'disabled'}`,
      'success'
    );
  }

  executeToggleHUD() {
    if (window.militarySystem && window.militarySystem.hud) {
      window.militarySystem.hud.toggle();
      this.notificationSystem.showNotification('HUD toggled', 'success');
    }
  }

  executeToggleGrid() {
    if (window.militarySystem && window.militarySystem.scan) {
      window.militarySystem.scan.toggle();
      this.notificationSystem.showNotification('Grid overlay toggled', 'success');
    }
  }

  setClassification(level) {
    let bgColor = '#0a0f0a';
    let borderColor = '#00ff41';

    if (level === 'SECRET') {
      borderColor = '#ff6b35';
    } else if (level === 'TOP SECRET') {
      borderColor = '#ff3232';
    }

    document.documentElement.style.setProperty('--military-accent', borderColor);
    this.notificationSystem.showNotification(
      `Classification set to ${level}`,
      level === 'TOP SECRET' ? 'critical' : 'warning'
    );
  }

  executeClearInput() {
    const textInput = document.getElementById('text-input');
    const authorInput = document.getElementById('author-input');
    const latInput = document.getElementById('lat-input');
    const lonInput = document.getElementById('lon-input');

    if (textInput) textInput.value = '';
    if (authorInput) authorInput.value = '';
    if (latInput) latInput.value = '';
    if (lonInput) lonInput.value = '';

    this.notificationSystem.showNotification('All inputs cleared', 'success');
  }

  executeToggleAudio() {
    if (window.MilitaryAudio) {
      window.MilitaryAudio.toggle();
      this.notificationSystem.showNotification('Audio toggled', 'success');
    }
  }

  executeFullScreenRadar() {
    if (window.militarySystem && window.militarySystem.scan) {
      this.notificationSystem.showNotification('Full screen radar activated', 'info');
    }
  }

  executeTriggerGlitch() {
    if (window.militarySystem && window.militarySystem.glitch) {
      window.militarySystem.glitch.trigger();
      this.notificationSystem.showNotification('Glitch effect triggered', 'warning');
    }
  }

  applyTemplate(templateType) {
    MilitaryBriefingTemplates.applyTemplateToInput(templateType);
  }

  showShortcutsModal() {
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      z-index: 10001;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    const content = document.createElement('div');
    content.style.cssText = `
      background: rgba(10, 15, 10, 0.95);
      border: 2px solid #00ff41;
      border-radius: 4px;
      padding: 32px;
      max-width: 700px;
      max-height: 80vh;
      overflow-y: auto;
      font-family: 'Courier New', monospace;
      color: #00ff41;
      box-shadow: 0 0 40px rgba(0, 255, 65, 0.3);
    `;

    const title = document.createElement('h2');
    title.style.cssText = 'margin: 0 0 24px 0; font-size: 16px; text-align: center; letter-spacing: 2px;';
    title.textContent = 'KEYBOARD SHORTCUTS';
    content.appendChild(title);

    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;';

    this.commands.forEach(cmd => {
      const item = document.createElement('div');
      item.style.cssText = `
        padding: 12px;
        border: 1px solid rgba(0, 255, 65, 0.3);
        border-radius: 2px;
        background: rgba(0, 255, 65, 0.05);
      `;

      const shortcut = document.createElement('div');
      shortcut.style.cssText = `
        background: rgba(0, 255, 65, 0.2);
        color: #ff6b35;
        padding: 4px 8px;
        border-radius: 2px;
        font-weight: bold;
        margin-bottom: 6px;
        display: inline-block;
        font-size: 11px;
      `;
      shortcut.textContent = cmd.shortcut;
      item.appendChild(shortcut);

      const name = document.createElement('div');
      name.style.cssText = 'font-weight: bold; margin-bottom: 4px;';
      name.textContent = cmd.name;
      item.appendChild(name);

      const desc = document.createElement('div');
      desc.style.cssText = 'font-size: 11px; color: #888;';
      desc.textContent = cmd.description;
      item.appendChild(desc);

      grid.appendChild(item);
    });

    content.appendChild(grid);

    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'CLOSE [ESC]';
    closeBtn.style.cssText = `
      width: 100%;
      padding: 12px;
      background: rgba(0, 255, 65, 0.2);
      border: 1px solid #00ff41;
      color: #00ff41;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      cursor: pointer;
      border-radius: 2px;
      transition: all 0.2s;
    `;
    closeBtn.onmouseover = () => {
      closeBtn.style.background = 'rgba(0, 255, 65, 0.3)';
      closeBtn.style.boxShadow = '0 0 10px rgba(0, 255, 65, 0.4)';
    };
    closeBtn.onmouseout = () => {
      closeBtn.style.background = 'rgba(0, 255, 65, 0.2)';
      closeBtn.style.boxShadow = 'none';
    };
    closeBtn.onclick = () => modal.remove();
    content.appendChild(closeBtn);

    modal.appendChild(content);
    document.body.appendChild(modal);

    const closeHandler = (e) => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', closeHandler);
      }
    };
    document.addEventListener('keydown', closeHandler);
  }
}

// ============================================================================
// KEYBOARD SHORTCUTS SYSTEM
// ============================================================================

class KeyboardShortcutsSystem {
  constructor(commandPalette) {
    this.commandPalette = commandPalette;
    this.setupListeners();
  }

  setupListeners() {
    document.addEventListener('keydown', (e) => this.handleKeydown(e));
  }

  handleKeydown(e) {
    // Ctrl+K: Command palette
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      this.commandPalette.open();
      return;
    }

    // Ctrl+G: Generate video
    if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
      e.preventDefault();
      const btn = document.getElementById('generate-btn');
      if (btn) btn.click();
      return;
    }

    // Ctrl+D: Download video
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
      e.preventDefault();
      const btn = document.getElementById('download-btn');
      if (btn) btn.click();
      return;
    }

    // Ctrl+N: Toggle night vision
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      document.body.classList.toggle('night-vision-mode');
      return;
    }

    // Ctrl+H: Toggle HUD
    if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
      e.preventDefault();
      if (window.militarySystem && window.militarySystem.hud) {
        window.militarySystem.hud.toggle();
      }
      return;
    }

    // Ctrl+M: Toggle audio mute
    if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
      e.preventDefault();
      if (window.MilitaryAudio) {
        window.MilitaryAudio.toggle();
      }
      return;
    }

    // F1: Show shortcuts help modal
    if (e.key === 'F1') {
      e.preventDefault();
      this.commandPalette.showShortcutsModal();
      return;
    }

    // F11: Toggle fullscreen
    if (e.key === 'F11') {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
      return;
    }

    // Escape: Close any modal
    if (e.key === 'Escape') {
      if (this.commandPalette.visible) {
        e.preventDefault();
        this.commandPalette.close();
      }
    }

    // Alt+1: Set UNCLASSIFIED
    if (e.altKey && e.key === '1') {
      e.preventDefault();
      this.commandPalette.setClassification('UNCLASSIFIED');
      return;
    }

    // Alt+2: Set SECRET
    if (e.altKey && e.key === '2') {
      e.preventDefault();
      this.commandPalette.setClassification('SECRET');
      return;
    }

    // Alt+3: Set TOP SECRET
    if (e.altKey && e.key === '3') {
      e.preventDefault();
      this.commandPalette.setClassification('TOP SECRET');
      return;
    }

    // Ctrl+L: Clear input
    if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
      e.preventDefault();
      const textInput = document.getElementById('text-input');
      const authorInput = document.getElementById('author-input');
      const latInput = document.getElementById('lat-input');
      const lonInput = document.getElementById('lon-input');

      if (textInput) textInput.value = '';
      if (authorInput) authorInput.value = '';
      if (latInput) latInput.value = '';
      if (lonInput) lonInput.value = '';
      return;
    }

    // Ctrl+R: Full screen radar
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
      e.preventDefault();
      if (window.militarySystem && window.militarySystem.scan) {
        window.militarySystem.scan.fullscreen();
      }
      return;
    }

    // Ctrl+E: Trigger glitch
    if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
      e.preventDefault();
      if (window.militarySystem && window.militarySystem.glitch) {
        window.militarySystem.glitch.trigger();
      }
      return;
    }

    // Ctrl+Alt+S: Apply SITREP template
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === 's') {
      e.preventDefault();
      MilitaryBriefingTemplates.applyTemplateToInput('SITREP');
      return;
    }

    // Ctrl+Alt+O: Apply OPORD template
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === 'o') {
      e.preventDefault();
      MilitaryBriefingTemplates.applyTemplateToInput('OPORD');
      return;
    }

    // Ctrl+Alt+F: Apply FRAGO template
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === 'f') {
      e.preventDefault();
      MilitaryBriefingTemplates.applyTemplateToInput('FRAGO');
      return;
    }
  }
}

// ============================================================================
// CSS ANIMATIONS & STYLES
// ============================================================================

function injectStyles() {
  const styleId = 'military-enhanced-styles';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    @keyframes slideInNotification {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @keyframes slideOutNotification {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }

    @keyframes notificationProgress {
      from {
        width: 100%;
      }
      to {
        width: 0;
      }
    }

    .military-notification-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .military-notification-toast {
      animation: slideInNotification 0.3s ease-out;
      pointer-events: auto;
      padding: 16px;
      border-radius: 4px;
      border-left: 4px solid;
      font-family: 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.5;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      min-height: 60px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      position: relative;
    }

    .command-palette-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      z-index: 9999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 100px;
    }

    .command-palette {
      width: 90%;
      max-width: 600px;
      background: rgba(10, 15, 10, 0.98);
      border: 2px solid #ff6b35;
      border-radius: 4px;
      box-shadow: 0 0 40px rgba(255, 107, 53, 0.5), 0 0 80px rgba(0, 0, 0, 0.8);
      overflow: hidden;
      font-family: 'Courier New', monospace;
    }

    .command-palette-results {
      max-height: 400px;
      overflow-y: auto;
      padding: 8px;
    }

    .command-palette-item {
      padding: 12px;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-radius: 2px;
      margin-bottom: 4px;
      background: rgba(255, 255, 255, 0.02);
      color: #aaa;
      transition: all 0.2s;
    }

    .command-palette-item:hover {
      background: rgba(255, 107, 53, 0.3);
      color: #ff6b35;
    }

    .command-palette-shortcut {
      background: rgba(0, 255, 65, 0.2);
      border: 1px solid rgba(0, 255, 65, 0.3);
      color: #00ff41;
      padding: 4px 8px;
      border-radius: 2px;
      font-size: 10px;
      margin-left: 12px;
      white-space: nowrap;
    }

    .night-vision-mode {
      filter: invert(0.2) grayscale(0.8);
    }

    .night-vision-mode body,
    .night-vision-mode * {
      background-color: rgba(0, 0, 0, 0.9);
      color: #00ff41;
    }

    .mission-timeline {
      position: fixed;
      right: 20px;
      bottom: 20px;
      width: 300px;
      max-height: 500px;
      background: rgba(10, 15, 10, 0.95);
      border: 2px solid #ff6b35;
      border-radius: 4px;
      z-index: 999;
      overflow-y: auto;
      box-shadow: 0 0 20px rgba(255, 107, 53, 0.3);
      font-family: 'Courier New', monospace;
    }

    .timeline-event {
      margin-bottom: 12px;
      padding: 12px;
      border-left: 3px solid;
      border-radius: 2px;
      cursor: pointer;
      transition: all 0.2s;
      background: rgba(255, 255, 255, 0.02);
    }

    .timeline-event:hover {
      background: rgba(255, 107, 53, 0.1);
      transform: translateX(4px);
    }

    .military-status-panel {
      position: fixed;
      bottom: 20px;
      left: 20px;
      background: rgba(10, 15, 10, 0.95);
      border: 2px solid #00ff41;
      border-radius: 4px;
      padding: 16px;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      color: #00ff41;
      min-width: 320px;
      z-index: 998;
      box-shadow: 0 0 20px rgba(0, 255, 65, 0.2);
    }

    .briefing-template {
      position: relative;
    }

    .briefing-template::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, #00ff41, transparent);
    }
  `;

  document.head.appendChild(style);
}

// ============================================================================
// MAIN INITIALIZATION
// ============================================================================

class MilitaryEnhancedFeatures {
  constructor() {
    this.notificationSystem = new MilitaryNotificationSystem();
    this.commandPalette = new CommandPalette(this.notificationSystem);
    this.keyboardShortcuts = new KeyboardShortcutsSystem(this.commandPalette);
    this.missionTimeline = new MissionTimeline();
    this.statusDashboard = new MilitaryStatusDashboard();

    // Override existing notification system if it exists
    if (window.militarySystem) {
      const originalShow = window.militarySystem.showNotification;
      window.militarySystem.showNotification = (msg, type = 'info') => {
        this.notificationSystem.showNotification(msg, type);
      };
    }
  }

  init() {
    injectStyles();
    this.notificationSystem.showNotification(
      'Enhanced features activated. Press Ctrl+K for command palette.',
      'success',
      { duration: 4000 }
    );
  }
}

// Auto-initialize on DOMContentLoaded
function initializeMilitaryEnhancedFeatures() {
  window.militaryEnhanced = new MilitaryEnhancedFeatures();
  window.militaryEnhanced.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeMilitaryEnhancedFeatures);
} else {
  initializeMilitaryEnhancedFeatures();
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MilitaryNotificationSystem,
    MissionTimeline,
    MilitaryStatusDashboard,
    MilitaryBriefingTemplates,
    CommandPalette,
    KeyboardShortcutsSystem,
    MilitaryEnhancedFeatures
  };
}
