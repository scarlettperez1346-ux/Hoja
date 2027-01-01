// Compresión de imágenes en el navegador antes de guardarlas.
import { putMedia } from './store.js';

const MAX_SIDE = 1600;
const QUALITY = 0.82;

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

const toBlob = (canvas, type, q) => new Promise((res) => canvas.toBlob((b) => res(b), type, q));

export async function compressImage(file, max = MAX_SIDE) {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file; // vectores y animaciones tal cual
  let source;
  try { source = window.createImageBitmap ? await createImageBitmap(file) : await loadImage(file); }
  catch { source = await loadImage(file); }
  const w = source.width; const hgt = source.height;
  const scale = Math.min(1, max / Math.max(w, hgt));
  const cw = Math.max(1, Math.round(w * scale)); const ch = Math.max(1, Math.round(hgt * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  let out = null;
  ctx.drawImage(source, 0, 0, cw, ch);
  out = await toBlob(canvas, 'image/webp', QUALITY);
  if (!out || out.type !== 'image/webp') {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
    out = await toBlob(canvas, 'image/jpeg', QUALITY);
  }
  if (source.close) source.close();
  if (!out) return file;
  return scale === 1 && out.size >= file.size ? file : out;
}

/** Comprime y guarda; devuelve el id de la imagen. */
export async function storeImage(file) {
  const blob = await compressImage(file);
  return putMedia(blob);
}

export function imageFiles(list) {
  return [...(list || [])].filter((f) => f && f.type && f.type.startsWith('image/'));
}

export function imagesFromClipboard(e) {
  const items = e.clipboardData ? [...e.clipboardData.items] : [];
  return items.filter((it) => it.kind === 'file' && it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
}

export function pickImage() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => resolve(input.files[0] || null);
    input.click();
  });
}
