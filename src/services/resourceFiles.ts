import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { generateId } from '../utils/helpers';
import { BROWSER_FILE, deleteAllBrowserFiles, deleteBrowserFile, keepBrowserFile, openBrowserFile } from './browserFiles';
import { EXPORT_FILES } from './saveTextFile';

// documentDirectory is null on web — guard every FileSystem call
const RESOURCES_DIR = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}resources/`
  : null;

const PHOTO_DIR = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}profile/` : null;
const PHOTO_SIZE = 256;

/** iOS moves the app's folder on every update, so a saved path is looked up again in today's folder. */
export function currentFileUri(uri: string): string {
  const inApp = uri.match(/\/((?:resources|profile)\/[^/]+)$/);
  return inApp && uri.startsWith('file:') && FileSystem.documentDirectory
    ? `${FileSystem.documentDirectory}${inApp[1]}`
    : uri;
}

/** The picker only lends us its file. Keeps a copy: a file on phones, a small embedded picture on web. */
export async function saveProfilePhoto(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    const picture = await createImageBitmap(await (await fetch(uri)).blob());
    const side = Math.min(picture.width, picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = PHOTO_SIZE;
    canvas.height = PHOTO_SIZE;
    canvas
      .getContext('2d')
      ?.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    return canvas.toDataURL('image/jpeg', 0.85);
  }
  if (!PHOTO_DIR) return uri;
  await FileSystem.deleteAsync(PHOTO_DIR, { idempotent: true });
  await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  const dest = `${PHOTO_DIR}${generateId()}.${extensionFromUri(uri, 'jpg')}`;
  await FileSystem.copyAsync({ from: uri, to: dest });
  return dest;
}

/** Everything Nexara has written outside its settings: added files, the photo and past exports. */
export async function deleteStoredFiles(): Promise<void> {
  if (Platform.OS === 'web') {
    await deleteAllBrowserFiles();
    return;
  }
  const { cacheDirectory } = FileSystem;
  const exported = cacheDirectory ? EXPORT_FILES.map((name) => `${cacheDirectory}${name}`) : [];
  await Promise.all(
    [RESOURCES_DIR, PHOTO_DIR, ...exported].map((path) =>
      path ? FileSystem.deleteAsync(path, { idempotent: true }) : undefined,
    ),
  );
}

async function ensureDir() {
  if (!RESOURCES_DIR) return;
  const info = await FileSystem.getInfoAsync(RESOURCES_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(RESOURCES_DIR, { intermediates: true });
  }
}

function extensionFromUri(uri: string, fallback: string) {
  const match = uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  return match ? match[1].toLowerCase() : fallback;
}

export async function saveResourceFile(sourceUri: string, kind: 'pdf' | 'image'): Promise<string> {
  if (Platform.OS === 'web') {
    // The picker's link dies with the page, so the file itself is kept.
    const file = await (await fetch(sourceUri)).blob();
    return keepBrowserFile(generateId(), file);
  }
  if (!RESOURCES_DIR) return sourceUri;
  await ensureDir();
  const ext = kind === 'pdf' ? 'pdf' : extensionFromUri(sourceUri, 'jpg');
  const dest = `${RESOURCES_DIR}${generateId()}.${ext}`;
  await FileSystem.copyAsync({ from: sourceUri, to: dest });
  return dest;
}

export async function deleteResourceFile(localUri?: string) {
  if (!localUri) return;
  try {
    if (localUri.startsWith(BROWSER_FILE)) {
      await deleteBrowserFile(localUri);
      return;
    }
    if (!RESOURCES_DIR) return;
    await FileSystem.deleteAsync(currentFileUri(localUri), { idempotent: true });
  } catch {
    // ignore missing files
  }
}

/** Turns a saved address into one that can be shown now. `release` frees it afterwards. */
export async function openSavedFile(saved: string): Promise<{ uri: string; release: () => void }> {
  if (saved.startsWith(BROWSER_FILE)) {
    const uri = await openBrowserFile(saved);
    return { uri, release: () => URL.revokeObjectURL(uri) };
  }
  return { uri: currentFileUri(saved), release: () => {} };
}

export function fileNameFromUri(uri: string) {
  const parts = uri.split('/');
  const last = parts[parts.length - 1] || 'Resource';
  return decodeURIComponent(last.replace(/\?.*$/, ''));
}
