export type SpeechAvailability = 'checking' | 'available' | 'unavailable';

const availabilityListeners = new Set<(status: SpeechAvailability) => void>();
let currentStatus: SpeechAvailability = 'checking';
let cachedJaVoice: SpeechSynthesisVoice | null = null;
let initialized = false;

function findJapaneseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const jaVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ja'));
  if (jaVoices.length === 0) return null;

  // Prefer natural/local Japanese voices
  const preferredNames = ['Kyoko', 'O-Ren', 'Haruka', 'Nanami', 'Google 日本語', 'Sayaka', 'Ayumi'];
  for (const name of preferredNames) {
    const match = jaVoices.find((v) => v.name.includes(name));
    if (match) return match;
  }
  const localVoice = jaVoices.find((v) => v.localService);
  return localVoice || jaVoices[0];
}

function notify() {
  availabilityListeners.forEach((fn) => fn(currentStatus));
}

function inspectVoices(): SpeechAvailability {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    currentStatus = 'unavailable';
    cachedJaVoice = null;
    notify();
    return currentStatus;
  }

  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) {
    // Voices might still be loading asynchronously on Chrome/iOS/Android
    return currentStatus;
  }

  const ja = findJapaneseVoice(voices);
  cachedJaVoice = ja;
  currentStatus = ja ? 'available' : 'unavailable';
  notify();
  return currentStatus;
}

export function initSpeechDetection(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!('speechSynthesis' in window)) {
    currentStatus = 'unavailable';
    notify();
    return;
  }

  inspectVoices();

  const handleVoicesChanged = () => {
    inspectVoices();
  };

  window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
  // Fallback timeout: some browsers never emit voiceschanged when voices are empty
  window.setTimeout(() => {
    if (currentStatus === 'checking') {
      const voices = window.speechSynthesis.getVoices();
      const ja = findJapaneseVoice(voices);
      cachedJaVoice = ja;
      currentStatus = ja ? 'available' : 'unavailable';
      notify();
    }
  }, 1500);
}

export function getSpeechAvailability(): SpeechAvailability {
  return currentStatus;
}

export function subscribeSpeechAvailability(
  listener: (status: SpeechAvailability) => void
): () => void {
  initSpeechDetection();
  availabilityListeners.add(listener);
  listener(currentStatus);
  return () => {
    availabilityListeners.delete(listener);
  };
}

export interface SpeakResult {
  ok: boolean;
  reason?: 'unsupported' | 'no-japanese-voice';
}

export function speakJapanese(
  text: string,
  rate = 1.0,
  onEnd?: () => void
): SpeakResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { ok: false, reason: 'unsupported' };
  }

  // Re-check voices in case they loaded lazily
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    const ja = findJapaneseVoice(voices);
    cachedJaVoice = ja;
    if (ja && currentStatus !== 'available') {
      currentStatus = 'available';
      notify();
    } else if (!ja && currentStatus !== 'unavailable') {
      currentStatus = 'unavailable';
      notify();
    }
  }

  if (!cachedJaVoice && currentStatus === 'unavailable') {
    return { ok: false, reason: 'no-japanese-voice' };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = Math.max(0.5, Math.min(1.5, rate));
    utterance.pitch = 1.0;
    if (cachedJaVoice) {
      utterance.voice = cachedJaVoice;
    }
    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }
    window.speechSynthesis.speak(utterance);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'unsupported' };
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
