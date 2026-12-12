import ambientForest from '../assets/timer/ambient-forest.webp';
import ambientHill from '../assets/timer/ambient-hill.jpg';
import ambientSunset from '../assets/timer/ambient-sunset.jpg';

export const TIMER_BACKGROUNDS = {
  ambient: [
    { id: 'ambient-forest', label: 'Forest Valley', src: ambientForest },
    { id: 'ambient-hill', label: 'Sunlit Valley', src: ambientHill },
    { id: 'ambient-sunset', label: 'Alpine Sunset', src: ambientSunset },
  ],
};

export const DEFAULT_TIMER_BACKGROUNDS = {
  ambient: 'ambient-forest',
};

const CUSTOM_BACKGROUND_STORAGE_KEY = 'study-timer-custom-bg';

function calculateToneFromCanvas(canvas, ctx) {
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let totalLuminance = 0;
  const pixelCount = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    totalLuminance +=
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  return totalLuminance / pixelCount > 150 ? 'light' : 'dark';
}

export function getImageBrightness(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('dark');
        return;
      }
      ctx.drawImage(img, 0, 0, 32, 32);
      resolve(calculateToneFromCanvas(canvas, ctx));
    };
    img.onerror = () => resolve('dark');
    img.src = src;
  });
}

export function loadCustomBackground() {
  try {
    const raw = localStorage.getItem(CUSTOM_BACKGROUND_STORAGE_KEY);
    if (!raw) return { src: '', tone: 'dark' };

    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      return {
        src: parsed.src || '',
        tone: parsed.tone || '',
      };
    }

    return { src: raw, tone: '' };
  } catch {
    return { src: '', tone: 'dark' };
  }
}

export function saveCustomBackground(background) {
  try {
    if (background?.src) {
      localStorage.setItem(
        CUSTOM_BACKGROUND_STORAGE_KEY,
        JSON.stringify(background)
      );
    } else {
      localStorage.removeItem(CUSTOM_BACKGROUND_STORAGE_KEY);
    }
  } catch {
    // Keep image in memory for the current session if storage quota is full
  }
}

export function processUploadedImage(file, maxWidth = 1920, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ src: reader.result, tone: 'dark' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 32;
        sampleCanvas.height = 32;
        const sampleCtx = sampleCanvas.getContext('2d');
        sampleCtx.drawImage(img, 0, 0, 32, 32);
        const tone = calculateToneFromCanvas(sampleCanvas, sampleCtx);

        resolve({
          src: canvas.toDataURL('image/jpeg', quality),
          tone,
        });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}