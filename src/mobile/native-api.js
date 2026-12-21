/**
 * Native API Bridge for Capacitor
 * Provides access to native device features
 */

import { App } from '@capacitor/app';
import { Haptics } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Browser } from '@capacitor/browser';
import { StatusBar } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

class NativeAPI {
  constructor() {
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;
    
    try {
      // Hide splash screen
      await SplashScreen.hide();
      
      // Set status bar style
      await StatusBar.setStyle({ style: 'dark' });
      await StatusBar.setBackgroundColor({ color: '#0F172A' });
      
      // Listen for app state changes
      App.addListener('appStateChange', this.handleAppStateChange.bind(this));
      
      // Listen for network changes
      Network.addListener('networkStatusChange', this.handleNetworkChange.bind(this));
      
      // Keyboard listeners
      Keyboard.addListener('keyboardWillShow', this.handleKeyboardShow.bind(this));
      Keyboard.addListener('keyboardWillHide', this.handleKeyboardHide.bind(this));
      
      this.initialized = true;
      console.log('📱 Native API initialized');
    } catch (error) {
      console.error('Native API initialization error:', error);
    }
  }

  handleAppStateChange(state) {
    console.log('App state changed:', state);
  }

  handleNetworkChange(status) {
    console.log('Network status changed:', status);
  }

  handleKeyboardShow(info) {
    // Adjust UI when keyboard appears
    document.body.style.paddingBottom = `${info.keyboardHeight + 20}px`;
  }

  handleKeyboardHide() {
    // Reset UI when keyboard hides
    document.body.style.paddingBottom = '0';
  }

  // Haptic feedback
  async vibrate(duration = 50) {
    try {
      await Haptics.vibrate({ duration });
    } catch (error) {
      console.error('Vibration error:', error);
    }
  }

  async hapticImpact(style = 'medium') {
    try {
      await Haptics.impact({ style });
    } catch (error) {
      console.error('Haptic impact error:', error);
    }
  }

  async hapticNotification(type = 'success') {
    try {
      await Haptics.notification({ type });
    } catch (error) {
      console.error('Haptic notification error:', error);
    }
  }

  // Share
  async share(options) {
    try {
      await Share.share({
        title: options.title || 'MovyQ',
        text: options.text || 'Check out MovyQ. Optimizing Money. Creating Value. Delivering Quality Returns.',
        url: options.url || 'https://movyq.com',
        dialogTitle: options.dialogTitle || 'Share MovyQ'
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  }

  // Open browser
  async openBrowser(url) {
    try {
      await Browser.open({ url });
    } catch (error) {
      console.error('Browser open error:', error);
    }
  }

  // File operations
  async writeFile(filename, data) {
    try {
      const result = await Filesystem.writeFile({
        path: filename,
        data: data,
        directory: Directory.Documents,
        encoding: 'utf8'
      });
      return result;
    } catch (error) {
      console.error('Write file error:', error);
      return null;
    }
  }

  async readFile(filename) {
    try {
      const result = await Filesystem.readFile({
        path: filename,
        directory: Directory.Documents,
        encoding: 'utf8'
      });
      return result.data;
    } catch (error) {
      console.error('Read file error:', error);
      return null;
    }
  }

  async deleteFile(filename) {
    try {
      await Filesystem.deleteFile({
        path: filename,
        directory: Directory.Documents
      });
      return true;
    } catch (error) {
      console.error('Delete file error:', error);
      return false;
    }
  }

  async listFiles() {
    try {
      const result = await Filesystem.readdir({
        path: '',
        directory: Directory.Documents
      });
      return result.files;
    } catch (error) {
      console.error('List files error:', error);
      return [];
    }
  }

  // Network status
  async getNetworkStatus() {
    try {
      const status = await Network.getStatus();
      return status;
    } catch (error) {
      console.error('Get network status error:', error);
      return { connected: false, connectionType: 'none' };
    }
  }

  // Get app info
  async getAppInfo() {
    try {
      const info = await App.getInfo();
      return info;
    } catch (error) {
      console.error('Get app info error:', error);
      return null;
    }
  }

  // Exit app
  async exitApp() {
    try {
      await App.exitApp();
    } catch (error) {
      console.error('Exit app error:', error);
    }
  }
}

export default new NativeAPI();