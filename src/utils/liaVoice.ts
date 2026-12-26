let activeAudio: HTMLAudioElement | null = null;
let currentAbortController: AbortController | null = null;

export function stopLiaSpeech(): void {
  if (currentAbortController) {
    currentAbortController.abort();
    currentAbortController = null;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserFallback(text: string, volume: number): Promise<'browser' | 'failed'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve('failed');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 1.02;
      utterance.pitch = 1.06;
      utterance.volume = Math.min(1, Math.max(0, volume / 100));

      const voices = window.speechSynthesis.getVoices();
      const spanishVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es') && /female|paulina|monica|helena|sabina|lucia|laura|sofia|google español/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));

      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      utterance.onend = () => resolve('browser');
      utterance.onerror = () => resolve('failed');
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve('failed');
    }
  });
}

export async function speakWithLia(
  text: string,
  options: {
    volume: number;
    muted: boolean;
    preferServerVoice?: boolean;
    onStart?: (engine: 'gemini-tts' | 'browser') => void;
    onEnd?: () => void;
  },
): Promise<'gemini-tts' | 'browser' | 'muted' | 'failed'> {
  if (options.muted || options.volume <= 0 || !text.trim()) {
    return 'muted';
  }

  stopLiaSpeech();
  const cleanText = text.replace(/[*_`#>~]+/g, '').trim();

  if (options.preferServerVoice !== false) {
    try {
      const controller = new AbortController();
      currentAbortController = controller;
      const res = await fetch('/api/lia/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText.slice(0, 600) }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audio.volume = Math.min(1, Math.max(0, options.volume / 100));
          activeAudio = audio;

          return await new Promise((resolve) => {
            audio.onended = () => {
              activeAudio = null;
              options.onEnd?.();
              resolve('gemini-tts');
            };
            audio.onerror = async () => {
              activeAudio = null;
              const fb = await speakWithBrowserFallback(cleanText, options.volume);
              options.onEnd?.();
              resolve(fb);
            };
            options.onStart?.('gemini-tts');
            audio.play().catch(async () => {
              activeAudio = null;
              const fb = await speakWithBrowserFallback(cleanText, options.volume);
              options.onEnd?.();
              resolve(fb);
            });
          });
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        options.onEnd?.();
        return 'muted';
      }
      // Fall back cleanly to Web Speech API
    }
  }

  options.onStart?.('browser');
  const result = await speakWithBrowserFallback(cleanText, options.volume);
  options.onEnd?.();
  return result;
}
