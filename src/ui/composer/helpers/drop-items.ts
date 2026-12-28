// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

// MIME type a drag announces when it carries files.
const FILES_DROP_TYPE = "Files";

// MIME type prefix identifying dropped image files.
const IMAGE_MIME_PREFIX = "image/";

/**
 * Reports whether a drag payload carries files, which may include images.
 *
 * Plain text drags return false so dragging text into the message box keeps working.
 *
 * @param dataTransfer the drag event's data transfer object, if any
 * @returns true when the drag announces files
 */
export function hasSupportedDropPayload(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer?.types) {
    return false;
  }

  // The announced types are readable while dragging; the files themselves only on drop.
  return Array.from(dataTransfer.types).includes(FILES_DROP_TYPE);
}

/**
 * Extracts the image files from a drop event's data transfer; other files are left out.
 *
 * @param dataTransfer the drop event's data transfer object, if any
 * @returns dropped image files in payload order
 */
export function extractDroppedImages(dataTransfer: DataTransfer | null): File[] {
  if (!dataTransfer) {
    return [];
  }

  // Collect image files from dataTransfer.files, falling back to dataTransfer.items when empty.
  const images: File[] = [];
  const fileList = Array.from(dataTransfer.files ?? []);
  if (fileList.length > 0) {
    for (const file of fileList) {
      if (file.type.startsWith(IMAGE_MIME_PREFIX)) {
        images.push(file);
      }
    }
  } else {
    for (const item of Array.from(dataTransfer.items ?? [])) {
      if (item.kind === "file" && item.type.startsWith(IMAGE_MIME_PREFIX)) {
        const file = item.getAsFile();
        if (file) {
          images.push(file);
        }
      }
    }
  }

  return images;
}
