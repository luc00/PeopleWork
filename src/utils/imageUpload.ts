const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const OUTPUT_SIZE = 256;
const JPEG_QUALITY = 0.8;

/**
 * Validates and compresses an uploaded collaborator photo into a crisp
 * square 256x256 JPEG data URL safe to persist in localStorage.
 */
export function processCollaboratorPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Seleziona un file immagine valido (JPG, PNG o WebP).'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('L’immagine supera gli 8 MB. Scegli un file più leggero.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file selezionato.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato immagine non supportato dal browser.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = OUTPUT_SIZE;
          canvas.height = OUTPUT_SIZE;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Impossibile elaborare la foto nel browser.'));
            return;
          }

          // Center-crop to square
          const srcSize = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - srcSize) / 2);
          const sy = Math.max(0, (img.height - srcSize) / 2);

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
          ctx.filter = 'grayscale(100%) contrast(1.06)';
          ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

          const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          resolve(dataUrl);
        } catch {
          reject(new Error('Errore durante il ridimensionamento della foto.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
