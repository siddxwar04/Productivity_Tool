import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export const BACKUP_FILE = 'nexara-export.json';
export const CALENDAR_FILE = 'Nexara.ics';
export const EXPORT_FILES = [BACKUP_FILE, CALENDAR_FILE];

/** Downloads the file on web; elsewhere writes it and opens the share sheet. */
export async function saveTextFile(
  fileName: string,
  contents: string,
  mimeType: string,
  dialogTitle: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const path = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(path, contents);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, { mimeType, dialogTitle });
  }
}
