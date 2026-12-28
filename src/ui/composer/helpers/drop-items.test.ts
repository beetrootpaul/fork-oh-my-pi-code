// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

import { describe, expect, test } from "bun:test";
import { extractDroppedImages, hasSupportedDropPayload } from "./drop-items";

/**
 * Builds a minimal DataTransfer-like object for drop helper unit tests.
 *
 * @param options MIME types, files and items to expose
 * @returns a fake DataTransfer
 */
function fakeDataTransfer(options: {
  types?: readonly string[];
  files?: readonly File[];
  items?: readonly { kind: string; type: string; getAsFile: () => File | null }[];
}): DataTransfer {
  return {
    types: options.types ?? [],
    files: (options.files ?? []) as unknown as FileList,
    items: (options.items ?? []) as unknown as DataTransferItemList,
  } as unknown as DataTransfer;
}

describe("hasSupportedDropPayload", () => {
  test("accepts a drag that carries files", () => {
    // Arrange: a drag payload with one file.
    const filesPayload = fakeDataTransfer({ types: ["Files"] });

    // Act: check the payload for support.
    const verdict = hasSupportedDropPayload(filesPayload);

    // Assert: the payload is accepted.
    expect(verdict).toBe(true);
  });

  test("rejects plain text drags and missing data transfer", () => {
    // Arrange: a plain-text drag payload.
    const textPayload = fakeDataTransfer({ types: ["text/plain", "text/html"] });

    // Act: check both null and plain-text payloads.
    const nullVerdict = hasSupportedDropPayload(null);
    const textVerdict = hasSupportedDropPayload(textPayload);

    // Assert: neither payload is treated as a file drop.
    expect(nullVerdict).toBe(false);
    expect(textVerdict).toBe(false);
  });
});

describe("extractDroppedImages", () => {
  test("extracts image files from dataTransfer.files and skips non-image files", () => {
    // Arrange: a mixed file list with images and a CSV.
    const png = new File(["png"], "shot.png", { type: "image/png" });
    const webp = new File(["webp"], "diagram.webp", { type: "image/webp" });
    const csv = new File(["a,b"], "data.csv", { type: "text/csv" });
    const dataTransfer = fakeDataTransfer({
      types: ["Files"],
      files: [png, csv, webp],
    });

    // Act: extract dropped images.
    const result = extractDroppedImages(dataTransfer);

    // Assert: only image files are collected.
    expect(result).toEqual([png, webp]);
  });

  test("falls back to dataTransfer.items when dataTransfer.files is empty", () => {
    // Arrange: an image exposed only through dataTransfer.items.
    const jpg = new File(["jpg"], "photo.jpg", { type: "image/jpeg" });
    const dataTransfer = fakeDataTransfer({
      types: ["Files"],
      files: [],
      items: [
        { kind: "string", type: "text/plain", getAsFile: () => null },
        { kind: "file", type: "image/jpeg", getAsFile: () => jpg },
      ],
    });

    // Act: extract dropped images.
    const result = extractDroppedImages(dataTransfer);

    // Assert: the image item is extracted.
    expect(result).toEqual([jpg]);
  });

  test("returns an empty list when dataTransfer is null", () => {
    // Arrange: no data transfer object.
    const dataTransfer = null;

    // Act: extract dropped images from null.
    const result = extractDroppedImages(dataTransfer);

    // Assert: no images are extracted.
    expect(result).toEqual([]);
  });
});
