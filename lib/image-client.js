// 浏览器端图片压缩与上传（只在客户端组件里调用）
export const MAX_IMAGE_BYTES = 1024 * 1024; // 1MB

function loadSource(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ draw: img, w: img.naturalWidth, h: img.naturalHeight, cleanup: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('这张图片读不出来，换一张试试'));
    };
    img.src = url;
  });
}

function render(source, maxDim, square) {
  const { draw, w, h } = source;
  let sx = 0;
  let sy = 0;
  let sw = w;
  let sh = h;
  if (square) {
    const side = Math.min(w, h);
    sx = (w - side) / 2;
    sy = (h - side) / 2;
    sw = side;
    sh = side;
  }
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const cw = Math.max(1, Math.round(sw * scale));
  const ch = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  // 先铺白底：png 的透明区域转成 jpg 不会变黑
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(draw, sx, sy, sw, sh, 0, 0, cw, ch);
  return { canvas, width: cw, height: ch };
}

function encode(canvas, quality) {
  return new Promise((resolve) => {
    if (canvas.toBlob) {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
      return;
    }
    const data = canvas.toDataURL('image/jpeg', quality);
    const bin = atob(data.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
    resolve(new Blob([arr], { type: 'image/jpeg' }));
  });
}

/**
 * 在浏览器里把图片压到 maxBytes 以下。
 * - 逐步降低 JPEG 质量（0.82 → 0.42），不够小就缩小尺寸再来一轮
 * - square=true 时中心裁成正方形（头像用）
 */
export async function compressImage(file, opts = {}) {
  const { maxDim = 1600, square = false, maxBytes = MAX_IMAGE_BYTES } = opts;
  if (!file) throw new Error('没有选择图片');
  if (file.type && !String(file.type).startsWith('image/')) throw new Error('只能上传图片文件');

  const source = await loadSource(file);
  try {
    let dim = maxDim;
    let best = null;
    for (let round = 0; round < 5; round += 1) {
      const { canvas, width, height } = render(source, dim, square);
      let quality = 0.82;
      while (quality >= 0.42) {
        const blob = await encode(canvas, quality);
        if (!blob) break;
        if (!best || blob.size < best.blob.size) best = { blob, width, height };
        if (blob.size <= maxBytes) return { blob, width, height, originalSize: file.size };
        quality -= 0.1;
      }
      dim = Math.round(dim * 0.78);
      if (dim < 420) break;
    }
    if (!best) throw new Error('图片压缩失败，换一张试试');
    return { ...best, originalSize: file.size, oversized: best.blob.size > maxBytes };
  } finally {
    source.cleanup();
  }
}

export async function uploadImage(blob) {
  const res = await fetch('/api/images', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'image/jpeg' },
    body: blob,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || '上传失败，请重试');
  return data;
}

export function formatBytes(n) {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}
