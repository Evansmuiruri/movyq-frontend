/**
 * Mobile module exports
 * All Capacitor native functionality
 */

export { default as CapacitorStorage } from './capacitor-storage';
export { default as NativeAPI } from './native-api';

// Check if running in Capacitor
export const isCapacitor = () => {
  return typeof window !== 'undefined' && window.Capacitor !== undefined;
};

// Check if running on Android
export const isAndroid = () => {
  return isCapacitor() && window.Capacitor.getPlatform() === 'android';
};

// Check if running on iOS
export const isIOS = () => {
  return isCapacitor() && window.Capacitor.getPlatform() === 'ios';
};

// Get platform name
export const getPlatform = () => {
  if (!isCapacitor()) return 'web';
  return window.Capacitor.getPlatform();
};