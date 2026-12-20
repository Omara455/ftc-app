// The portal's files and photos need the Authorization header (API.md, change 25):
// task attachments, my own submission files, and my photo. None of them are public links.
//   authedImage(url)  → an expo-image source with the header (photo URLs carry ?v=, so the
//                       cache never shows an old photo)
//   openFile(file)    → download with the header, then hand the local copy to the OS
import { File, Paths } from 'expo-file-system';
import type { ImageSource } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';

import { authHeaders } from '@/api/client';
import type { FileRef } from '@/api/types';
import { MOCK_MODE } from '@/config/env';

/** Remote URLs get the header; local ones (a photo just picked) are passed through. */
export function authedImage(uri: string): ImageSource {
  return /^https?:/.test(uri) ? { uri, headers: authHeaders() } : { uri };
}

/** A safe local file name: the original name, minus path separators. */
const localName = (name: string) => name.replace(/[\\/:*?"<>|]/g, '_') || 'file';

/** Opens a protected file: downloads it with the token, then shows the system's open/share sheet. */
export async function openFile(file: FileRef): Promise<void> {
  // Mock fixtures point at placeholder URLs, and a just-picked file is already local.
  if (MOCK_MODE || !/^https?:/.test(file.url)) {
    await Linking.openURL(file.url);
    return;
  }
  if (Platform.OS === 'web') {
    const res = await fetch(file.url, { headers: authHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const href = URL.createObjectURL(await res.blob());
    window.open(href, '_blank');
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
    return;
  }
  const dest = new File(Paths.cache, localName(file.name));
  const local = await File.downloadFileAsync(file.url, dest, {
    headers: authHeaders(),
    idempotent: true,
  });
  await Sharing.shareAsync(local.uri);
}
