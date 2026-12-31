/**
 * Integrated English & Tamil Voice Guidance and Command service using Web Speech API.
 * Gracefully degrades when SpeechSynthesis or SpeechRecognition is unavailable.
 */

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.speechSynthesis);
}

export function speakText(text, { language = 'en', enabled = true, rate = 0.95, volume = 1 } = {}) {
  if (!enabled || !text || !isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = language === 'ta' ? 'ta-IN' : 'en-US';
    utterance.rate = Math.min(1.5, Math.max(0.6, Number(rate) || 0.95));
    utterance.volume = Math.min(1, Math.max(0, Number(volume) || 1));
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech errors gracefully
  }
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

const COMMAND_MAP = [
  { action: 'pause', keywords: ['pause', 'wait', 'hold', 'இடைநிறுத்து', 'நிறுத்து'] },
  { action: 'resume', keywords: ['resume', 'continue', 'தொடர்'] },
  { action: 'stop', keywords: ['stop', 'end', 'finish', 'முடி'] },
  { action: 'start', keywords: ['start', 'begin', 'go', 'தொடங்கு', 'ஆரம்பி'] },
];

export function createVoiceCommandListener({ language = 'en', onCommand, onStatusChange }) {
  if (!isSpeechRecognitionSupported()) {
    onStatusChange?.('unsupported');
    return null;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = language === 'ta' ? 'ta-IN' : 'en-US';

  let running = false;

  recognition.onresult = (event) => {
    const result = event.results[event.results.length - 1];
    const transcript = (result?.[0]?.transcript || '').toLowerCase().trim();
    if (!transcript) return;

    for (const entry of COMMAND_MAP) {
      if (entry.keywords.some((kw) => transcript.includes(kw))) {
        onCommand?.(entry.action, transcript);
        return;
      }
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      onStatusChange?.('permission_denied');
      running = false;
    } else {
      onStatusChange?.('error');
    }
  };

  recognition.onend = () => {
    if (running) {
      try {
        recognition.start();
      } catch {
        running = false;
      }
    }
  };

  return {
    start() {
      if (running) return;
      try {
        running = true;
        recognition.start();
        onStatusChange?.('listening');
      } catch {
        running = false;
        onStatusChange?.('error');
      }
    },
    stop() {
      running = false;
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
      onStatusChange?.('idle');
    },
  };
}
