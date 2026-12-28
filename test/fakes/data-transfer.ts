// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

// What a drag payload carries; a test names only the parts it needs.
export interface DragContent {
  // Text payloads by MIME type, such as dragged text.
  readonly data?: Readonly<Record<string, string>>;
  // Dropped files, as most drops expose them.
  readonly files?: readonly File[];
  // Payload entries, for drops that expose their files only here.
  readonly items?: readonly Pick<DataTransferItem, "kind" | "type" | "getAsFile">[];
}

/**
 * Creates the data transfer of a drag event, announcing its types as a browser does.
 *
 * The types follow from the content: one per text payload, plus `Files` when any file is present.
 *
 * @param content the text payloads, files and items being dragged
 * @returns a data transfer with the members a drop handler reads
 */
export function fakeDataTransfer({ data = {}, files = [], items = [] }: DragContent): DataTransfer {
  // Derive the types so they can never contradict the content.
  const hasFiles = files.length > 0 || items.some((item) => item.kind === "file");
  const types = [...Object.keys(data), ...(hasFiles ? ["Files"] : [])];

  return {
    types,
    files,
    items,
    dropEffect: "none",
    getData: (mimeType: string) => data[mimeType] ?? "",
  } as unknown as DataTransfer;
}
