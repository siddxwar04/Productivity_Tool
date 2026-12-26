/** Web only: a short chime, and a browser notification if the person has allowed them. */

export type BrowserNotifications = 'unsupported' | 'default' | 'granted' | 'denied';

export function browserNotifications(): BrowserNotifications {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** Must be called from a tap or click. */
export async function askForBrowserNotifications(): Promise<BrowserNotifications> {
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Two soft rising notes. Browsers only allow sound after the page has been clicked, so this can be silent. */
export function playChime(): void {
  try {
    const context = new AudioContext();
    const start = context.currentTime + 0.05;
    [659.25, 880].forEach((frequency, index) => {
      const at = start + index * 0.22;
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.18, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      tone.connect(volume).connect(context.destination);
      tone.start(at);
      tone.stop(at + 0.55);
    });
    setTimeout(() => void context.close(), 1500);
  } catch {
    // No sound is better than an error at the end of a session.
  }
}

export function signalInBrowser(title: string, body: string): void {
  playChime();
  if (browserNotifications() !== 'granted') return;
  try {
    // The tag stops a second open tab from showing the same one twice.
    new Notification(title, { body, tag: 'nexara-focus-end', icon: '/icon-192.png' });
  } catch {
    // Phone browsers refuse this without a service worker.
  }
}
