/**
 * Shrinks a photo before upload. Phone photos are 3-8 MB; the scanner reads a 1600px JPEG just as well,
 * and it uploads in a second on mobile data.
 */
const MAX_SOURCE_BYTES = 30 * 1024 * 1024;

const loadBitmap = async (file) => {
    if (typeof createImageBitmap === 'function') {
        try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* fall through to <img> */ }
    }
    const url = URL.createObjectURL(file);
    try {
        return await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('decode'));
            img.src = url;
        });
    } finally {
        URL.revokeObjectURL(url);
    }
};

export async function photoToJpegBase64(file, { maxSide = 1600, quality = 0.82 } = {}) {
    if (!file) throw new Error('No photo was chosen');
    if (!/^image\//.test(file.type || '')) throw new Error('Please choose a photo (JPEG or PNG).');
    if (file.size > MAX_SOURCE_BYTES) throw new Error('That photo is too large. Try again with a smaller one.');

    let bitmap;
    try {
        bitmap = await loadBitmap(file);
    } catch (e) {
        throw new Error('This photo format could not be opened. Take the photo again with the camera button, or use a JPEG/PNG.');
    }
    const width = bitmap.width || bitmap.naturalWidth;
    const height = bitmap.height || bitmap.naturalHeight;
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // transparent PNGs would otherwise turn black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (bitmap.close) bitmap.close();

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return { data: dataUrl.slice(dataUrl.indexOf(',') + 1), media_type: 'image/jpeg', width: canvas.width, height: canvas.height };
}
