// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

import * as l10n from "@vscode/l10n";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { isSupportedDroppedImage } from "./use-composer-draft";

/**
 * Reports whether a drag event carries OS files.
 *
 * @param event the drag or drop event to inspect
 * @returns true when the transfer declares file items
 */
function hasDraggedFiles(event: DragEvent<HTMLElement>): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/**
 * Drag-and-drop state, notice, and event handlers returned by {@link useImageDrop}.
 */
export interface ImageDropState {
  // Whether OS files are currently dragged over the drop target.
  readonly isDragOver: boolean;
  // Status message shown after dropping unsupported files.
  readonly dropNotice: string | undefined;
  // Clears the current drop notice.
  readonly dismissNotice: () => void;
  // Event handlers to spread onto the composer root element.
  readonly handlers: {
    readonly onDragEnter: (event: DragEvent<HTMLElement>) => void;
    readonly onDragOver: (event: DragEvent<HTMLElement>) => void;
    readonly onDragLeave: (event: DragEvent<HTMLElement>) => void;
    readonly onDropCapture: (event: DragEvent<HTMLElement>) => void;
  };
}

/**
 * Manages OS drag-and-drop of supported raster images onto the composer.
 *
 * Tracks nested element crossings so the drop highlight stays active inside
 * child elements, attaches supported images, and shows a dismissible notice
 * pointing to the + button for any other dropped file (including SVG).
 *
 * @param options drop eligibility and callbacks for attaching and focusing
 * @returns the drag highlight state, optional notice, dismiss action, and event handlers
 */
export function useImageDrop({
  canDrop,
  shouldClearNotice,
  onAttachImages,
  onFocusInput,
}: {
  canDrop: boolean;
  shouldClearNotice: boolean;
  onAttachImages: (files: readonly File[]) => void;
  onFocusInput: () => void;
}): ImageDropState {
  const dragDepthRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [dropNotice, setDropNotice] = useState<string>();

  // Clear any active drop highlight or notice when the target can no longer accept images.
  useEffect(() => {
    if (!canDrop) {
      dragDepthRef.current = 0;
      setIsDragOver(false);
    }
    if (shouldClearNotice) {
      setDropNotice(undefined);
    }
  }, [canDrop, shouldClearNotice]);

  /**
   * Highlights the composer while OS files enter it, tracking nested child crossings.
   *
   * @param event the dragenter event on the composer surface
   */
  const onDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!canDrop || !hasDraggedFiles(event)) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  /**
   * Allows dropping OS files onto the composer and advertises a copy effect.
   *
   * @param event the dragover event on the composer surface
   */
  const onDragOver = (event: DragEvent<HTMLElement>) => {
    if (!canDrop || !hasDraggedFiles(event)) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  };

  /**
   * Clears the drop highlight once the dragged files leave the composer boundary.
   *
   * @param event the dragleave event on the composer surface
   */
  const onDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!hasDraggedFiles(event) || dragDepthRef.current === 0) {
      return;
    }
    dragDepthRef.current -= 1;
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  /**
   * Attaches supported dropped images and shows a notice for any other dropped file.
   *
   * @param event the drop event on the composer surface
   */
  const onDropCapture = (event: DragEvent<HTMLElement>) => {
    // Reset the drag indicator even if the drop is ignored.
    dragDepthRef.current = 0;
    setIsDragOver(false);

    // Let non-file drops such as dragged text behave normally.
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!hasDraggedFiles(event) && files.length === 0) {
      return;
    }
    event.preventDefault();
    if (!canDrop) {
      return;
    }

    // Separate supported raster images from every other file, including SVG.
    const supported: File[] = [];
    const unsupported: File[] = [];
    for (const file of files) {
      if (isSupportedDroppedImage(file)) {
        supported.push(file);
      } else {
        unsupported.push(file);
      }
    }

    // Attach valid images and explain how to attach unsupported files via the + button.
    if (supported.length > 0) {
      onAttachImages(supported);
    }
    if (unsupported.length > 0) {
      setDropNotice(
        l10n.t(
          "Only PNG, JPEG, GIF, and WebP images can be dropped. Use the + button to attach other files.",
        ),
      );
    } else if (supported.length > 0) {
      setDropNotice(undefined);
    }
    onFocusInput();
  };

  return {
    isDragOver,
    dropNotice,
    dismissNotice: () => setDropNotice(undefined),
    handlers: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDropCapture,
    },
  };
}
