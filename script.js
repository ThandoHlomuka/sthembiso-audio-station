/* ============================================================================
   STHEMBISO AUDIO STATION - Professional Web-Based DAW
   Copyright (c) 2026 Thando Hlomuka. All Rights Reserved.
   
   This code is protected under proprietary license.
   Unauthorized copying, distribution, or use is strictly prohibited.
   See LICENSE file for full terms.
   Contact: thandohlomuka8@gmail.com
   ========================================================================== */

// ==================== AUDIO ENGINE ====================
class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.isInitialized = false;
        this.bpm = 120;
        this.isPlaying = false;
        this.currentTime = 0;
        this.tracks = [];
        this.currentStep = 0;
        
        // Drum sounds (synthesized)
        this.drums = {
            kick: { freq: 60, decay: 0.5 },
            snare: { freq: 200, decay: 0.3 },
            hihat: { freq: 800, decay: 0.1 },
            clap: { freq: 400, decay: 0.4 },
            tom: { freq: 100, decay: 0.4 }
        };
    }
    
    init() {
        if (this.isInitialized) return;
        
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.connect(this.audioContext.destination);
            this.masterGain.gain.value = 0.8;
            this.isInitialized = true;
            console.log('✓ Audio Engine initialized');
        } catch (error) {
            console.error('✗ Audio Engine failed:', error);
        }
    }
    
    // Synthesize drum sounds
    playDrumSound(type) {
        if (!this.isInitialized) this.init();
        
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        const drum = this.drums[type] || this.drums.kick;
        
        osc.frequency.setValueAtTime(drum.freq, this.audioContext.currentTime);
        gain.gain.setValueAtTime(1, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + drum.decay);
        
        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + drum.decay);
    }
    
    // Create synthesizer voice
    createVoice(frequency) {
        if (!this.isInitialized) this.init();
        
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        
        osc.frequency.value = frequency;
        filter.type = 'lowpass';
        filter.frequency.value = 2000;
        gain.gain.value = 0.3;
        
        return { osc, gain, filter };
    }
    
    playNote(frequency, duration = 0.5) {
        const voice = this.createVoice(frequency);
        voice.osc.start(this.audioContext.currentTime);
        voice.gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        voice.osc.stop(this.audioContext.currentTime + duration);
    }
    
    setBPM(bpm) {
        this.bpm = bpm;
        document.getElementById('bpmValue').textContent = bpm;
    }
    
    togglePlay() {
        this.isPlaying = !this.isPlaying;
        const playBtn = document.querySelector('.transport-btn.play i');
        
        if (this.isPlaying) {
            playBtn.classList.remove('fa-play');
            playBtn.classList.add('fa-pause');
            this.startSequencer();
        } else {
            playBtn.classList.remove('fa-pause');
            playBtn.classList.add('fa-play');
            this.stopSequencer();
        }
    }
    
    stop() {
        this.isPlaying = false;
        this.currentTime = 0;
        this.currentStep = 0;
        const playBtn = document.querySelector('.transport-btn.play i');
        playBtn.classList.remove('fa-pause');
        playBtn.classList.add('fa-play');
        this.stopSequencer();
    }
    
    startSequencer() {
        const stepTime = (60 / this.bpm) / 4 * 1000; // 16th notes
        this.sequencerInterval = setInterval(() => {
            this.currentStep = (this.currentStep + 1) % 16;
            this.updatePlayhead();
            this.playStep(this.currentStep);
        }, stepTime);
    }
    
    stopSequencer() {
        if (this.sequencerInterval) {
            clearInterval(this.sequencerInterval);
        }
    }
    
    updatePlayhead() {
        const playhead = document.getElementById('playhead');
        const stepWidth = 30; // width of each step
        playhead.style.left = (250 + this.currentStep * stepWidth) + 'px';
        
        // Update time display
        const totalSeconds = this.currentTime;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = Math.floor(totalSeconds % 60);
        const ms = Math.floor((totalSeconds % 1) * 100);
        document.getElementById('currentTime').textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(ms).padStart(2, '0')}`;
        
        this.currentTime += (60 / this.bpm) / 4;
    }
    
    playStep(step) {
        // Play active steps in sequencer
        document.querySelectorAll('.step-row').forEach(row => {
            const steps = row.querySelectorAll('.step');
            if (steps[step] && steps[step].classList.contains('active')) {
                const instrument = row.dataset.instrument;
                this.playDrumSound(instrument);
            }
            
            // Update current step visual
            steps.forEach((s, i) => {
                s.classList.toggle('current', i === step);
            });
        });
    }
}

// Global audio engine instance
const audio = new AudioEngine();

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎵 Sthembiso Audio Station loaded');
    
    // Initialize with user interaction
    document.addEventListener('click', () => {
        if (!audio.isInitialized) {
            audio.init();
        }
    }, { once: true });
    
    // Create initial tracks
    createTrack('Audio 1', 'audio');
    createTrack('MIDI 1', 'midi');
    createTrack('Drums 1', 'drums');
    
    // Generate piano keys
    generatePianoKeys();
    generateMidiKeyboard();
    generateTimelineRuler();
    
    // Initialize step sequencer
    initStepSequencer();
});

// ==================== TRANSPORT CONTROLS ====================
function togglePlay() {
    audio.togglePlay();
}

function stopPlayback() {
    audio.stop();
}

function record() {
    if (!audio.isInitialized) audio.init();
    alert('🔴 Recording mode activated!\n\nClick on drum pads or piano keys to record.');
}

// ==================== TRACK MANAGEMENT ====================
let trackCount = 0;

function createTrack(name, type) {
    trackCount++;
    const trackId = `track-${trackCount}`;
    
    const trackList = document.getElementById('trackList');
    const trackItem = document.createElement('div');
    trackItem.className = 'track-item';
    trackItem.id = trackId;
    trackItem.innerHTML = `
        <div class="track-info">
            <div class="track-icon">
                <i class="fas fa-${type === 'drums' ? 'drum' : type === 'midi' ? 'music' : 'waveform'}"></i>
            </div>
            <div>
                <div class="track-name">${name}</div>
                <div style="font-size: 0.75rem; color: var(--gray);">${type.toUpperCase()}</div>
            </div>
        </div>
        <div class="track-controls">
            <button class="track-btn mute" onclick="toggleMute('${trackId}')" title="Mute">
                <i class="fas fa-volume-mute"></i>
            </button>
            <button class="track-btn solo" onclick="toggleSolo('${trackId}')" title="Solo">
                <i class="fas fa-headphones"></i>
            </button>
            <button class="track-btn" onclick="deleteTrack('${trackId}')" title="Delete">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    trackItem.addEventListener('click', (e) => {
        if (!e.target.closest('.track-btn')) {
            selectTrack(trackId);
        }
    });
    
    trackList.appendChild(trackItem);
    
    // Add to mixer
    addMixerChannel(trackId, name);
    
    // Add track lane
    addTrackLane(trackId, name);
}

function addTrack() {
    const name = prompt('Track name:', `Track ${trackCount + 1}`);
    if (name) {
        const type = prompt('Track type (audio/midi/drums):', 'audio');
        createTrack(name, type || 'audio');
    }
}

function selectTrack(trackId) {
    document.querySelectorAll('.track-item').forEach(t => t.classList.remove('active'));
    document.getElementById(trackId).classList.add('active');
    
    // Show properties
    showTrackProperties(trackId);
}

function toggleMute(trackId) {
    const btn = document.querySelector(`#${trackId} .mute`);
    btn.classList.toggle('active');
    console.log(`Mute ${trackId}: ${btn.classList.contains('active')}`);
}

function toggleSolo(trackId) {
    const btn = document.querySelector(`#${trackId} .solo`);
    btn.classList.toggle('active');
    console.log(`Solo ${trackId}: ${btn.classList.contains('active')}`);
}

function deleteTrack(trackId) {
    if (confirm('Delete this track?')) {
        document.getElementById(trackId).remove();
        document.querySelector(`.mixer-channel[data-track="${trackId}"]`)?.remove();
        document.querySelector(`.track-lane[data-track="${trackId}"]`)?.remove();
    }
}

function showTrackProperties(trackId) {
    const panel = document.getElementById('rightPanel');
    const track = document.getElementById(trackId);
    const trackName = track.querySelector('.track-name').textContent;
    
    panel.innerHTML = `
        <h3><i class="fas fa-sliders-h"></i> ${trackName}</h3>
        <div style="margin-top: 1rem;">
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: var(--gray);">Volume</label>
                <input type="range" min="0" max="100" value="80" style="width: 100%;">
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: var(--gray);">Pan</label>
                <input type="range" min="-100" max="100" value="0" style="width: 100%;">
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: var(--gray);">Input</label>
                <select>
                    <option>Input 1</option>
                    <option>Input 2</option>
                    <option> Stereo</option>
                </select>
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: var(--gray);">Output</label>
                <select>
                    <option>Master</option>
                    <option>Bus 1</option>
                    <option>Bus 2</option>
                </select>
            </div>
        </div>
    `;
}

// ==================== MIXER ====================
function addMixerChannel(trackId, name) {
    const mixer = document.getElementById('mixerChannels');
    const channel = document.createElement('div');
    channel.className = 'mixer-channel';
    channel.dataset.track = trackId;
    channel.innerHTML = `
        <div style="font-size: 0.85rem; font-weight: 600; margin-bottom: 0.5rem;">${name}</div>
        <div class="channel-fader">
            <input type="range" class="fader" min="0" max="100" value="80" orient="vertical">
        </div>
        <div style="display: flex; gap: 0.3rem; justify-content: center;">
            <button class="track-btn mute" style="width: 24px; height: 24px; font-size: 0.7rem;">M</button>
            <button class="track-btn solo" style="width: 24px; height: 24px; font-size: 0.7rem;">S</button>
        </div>
    `;
    mixer.appendChild(channel);
}

// ==================== SEQUENCER ====================
function addTrackLane(trackId, name) {
    const lanes = document.getElementById('trackLanes');
    const lane = document.createElement('div');
    lane.className = 'track-lane';
    lane.dataset.track = trackId;
    lane.style.cssText = `
        height: 60px;
        border-bottom: 1px solid var(--border);
        position: relative;
        background: var(--bg-dark);
    `;
    lanes.appendChild(lane);
}

function generateTimelineRuler() {
    const ruler = document.getElementById('timelineRuler');
    for (let i = 0; i < 64; i++) {
        const marker = document.createElement('div');
        marker.style.cssText = `
            width: 30px;
            flex-shrink: 0;
            border-right: 1px solid var(--border);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.75rem;
            color: var(--text-secondary);
        `;
        marker.textContent = i % 4 === 0 ? Math.floor(i / 4) + 1 : '';
        ruler.appendChild(marker);
    }
}

function initStepSequencer() {
    const instruments = ['kick', 'snare', 'hihat', 'clap'];
    
    instruments.forEach(inst => {
        const row = document.querySelector(`.step-row[data-instrument="${inst}"]`);
        if (row) {
            for (let i = 0; i < 16; i++) {
                const step = document.createElement('div');
                step.className = 'step';
                step.dataset.step = i;
                step.onclick = () => {
                    step.classList.toggle('active');
                    if (step.classList.contains('active')) {
                        audio.playDrumSound(inst);
                    }
                };
                row.appendChild(step);
            }
        }
    });
}

// ==================== DRUM MACHINE ====================
function playDrum(type) {
    if (!audio.isInitialized) audio.init();
    
    const pad = document.querySelector(`.drum-pad[data-sound="${type}"]`);
    pad.classList.add('active');
    setTimeout(() => pad.classList.remove('active'), 100);
    
    audio.playDrumSound(type);
}

// Keyboard shortcuts for drum pads
document.addEventListener('keydown', (e) => {
    const keyMap = {
        'a': 'kick',
        's': 'snare',
        'd': 'hihat-closed',
        'f': 'hihat-open',
        'j': 'clap',
        'k': 'tom-low',
        'l': 'tom-mid',
        ';': 'tom-high'
    };
    
    if (keyMap[e.key.toLowerCase()]) {
        playDrum(keyMap[e.key.toLowerCase()]);
    }
});

// ==================== PIANO & MIDI ====================
function generatePianoKeys() {
    const pianoKeys = document.getElementById('pianoKeys');
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    for (let octave = 4; octave >= 2; octave--) {
        notes.forEach(note => {
            const key = document.createElement('div');
            key.className = `piano-key ${note.includes('#') ? 'black' : 'white'}`;
            key.textContent = `${note}${octave}`;
            key.onclick = () => {
                const freq = noteToFreq(note, octave);
                audio.playNote(freq);
                key.classList.add('active');
                setTimeout(() => key.classList.remove('active'), 200);
            };
            pianoKeys.appendChild(key);
        });
    }
}

function generateMidiKeyboard() {
    const keyboard = document.getElementById('midiKeyboard');
    const keysContainer = document.createElement('div');
    keysContainer.className = 'midi-keys';
    
    const whiteKeys = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const blackKeys = ['C#', 'D#', null, 'F#', 'G#', 'A#', null];
    
    for (let octave = 4; octave >= 3; octave--) {
        whiteKeys.forEach((note, i) => {
            const key = document.createElement('div');
            key.className = 'midi-key';
            key.dataset.note = note + octave;
            key.onmousedown = () => {
                audio.playNote(noteToFreq(note, octave));
                key.classList.add('active');
            };
            key.onmouseup = () => key.classList.remove('active');
            key.onmouseleave = () => key.classList.remove('active');
            keysContainer.appendChild(key);
            
            if (blackKeys[i]) {
                const blackKey = document.createElement('div');
                blackKey.className = 'midi-key black';
                blackKey.dataset.note = blackKeys[i] + octave;
                blackKey.onmousedown = () => {
                    audio.playNote(noteToFreq(blackKeys[i], octave));
                    blackKey.classList.add('active');
                };
                blackKey.onmouseup = () => blackKey.classList.remove('active');
                blackKey.onmouseleave = () => blackKey.classList.remove('active');
                keysContainer.appendChild(blackKey);
            }
        });
    }
    
    keyboard.appendChild(keysContainer);
}

function noteToFreq(note, octave) {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const noteIndex = notes.indexOf(note);
    const midiNumber = (octave + 1) * 12 + noteIndex;
    return 440 * Math.pow(2, (midiNumber - 69) / 12);
}

// ==================== PANELS ====================
function showPanel(panelName) {
    const panel = document.getElementById(`${panelName}Panel`);
    panel.classList.add('active');
}

function closePanel(panelName) {
    document.getElementById(`${panelName}Panel`).classList.remove('active');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
}

// ==================== BPM CONTROL ====================
function setBPM(value) {
    audio.setBPM(value);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
    }
});

console.log('🎹 Ready to make music!');
console.log('💡 Tip: Press SPACE to play/pause');
console.log('💡 Tip: Press A,S,D,F,J,K,L for drum pads');
