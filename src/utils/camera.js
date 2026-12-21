import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource, CameraDirection } from '@capacitor/camera';

/** True inside the Android/iOS app, where the real camera can be opened directly. */
export const nativeCameraAvailable = () => Capacitor.isNativePlatform();

const dataUrlToFile = (dataUrl, name = 'photo.jpg') => {
    const comma = dataUrl.indexOf(',');
    const mime = (/^data:([^;]+);base64/.exec(dataUrl.slice(0, comma)) || [])[1] || 'image/jpeg';
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], name, { type: mime });
};

/**
 * Opens the phone camera straight away (no "choose a file" step) and returns the photo as a File.
 * Returns null if the person closes the camera without taking a picture.
 * Throws an Error with a message that is safe to show when the camera cannot be used.
 */
export async function takePhotoFile() {
    try {
        const photo = await Camera.getPhoto({
            source: CameraSource.Camera,
            direction: CameraDirection.Rear,
            resultType: CameraResultType.DataUrl,
            quality: 85,
            width: 1800,
            correctOrientation: true,
            saveToGallery: false,
            allowEditing: false,
        });
        if (!photo || !photo.dataUrl) return null;
        return dataUrlToFile(photo.dataUrl);
    } catch (err) {
        const text = String((err && err.message) || err || '');
        if (/cancel|dismiss/i.test(text)) return null;
        if (/denied|permission/i.test(text)) {
            throw new Error('Camera access is turned off. Open your phone Settings, go to Apps, MovyQ, Permissions, and allow Camera.');
        }
        throw new Error('The camera could not be opened. Please try again, or use Upload photo.');
    }
}
