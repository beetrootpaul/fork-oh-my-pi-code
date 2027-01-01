// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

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
 * Drag-and-drop state and event handlers returned by {@link useImageDrop}.
 */
interface ImageDropState {
  // Whether OS files are currently dragged over the drop target.
  readonly isDragOver: boolean;
  // Event handlers to spread onto the composer root element.
  readonly handlers: {
    readonly onDragEnter: (event: DragEvent<HTMLElement>) => void;
    readonly onDragOver: (event: DragEvent<HTMLElement>) => void;
    readonly onDragLeave: (event: DragEvent<HTMLElement>) => void;
    readonly onDropCapture: (event: DragEvent<HTMLElement>) => void;
    readonly onDrop: (event: DragEvent<HTMLElement>) => void;
  };
}

/**
 * Manages OS drag-and-drop of supported raster images onto the composer.
 *
 * Tracks nested element crossings so the drop highlight stays active inside
 * child elements and attaches supported raster images. Drops with no supported
 * raster images fall through to the message box so text files and SVG markup
 * can be inserted as text; mixed drops attach only the supported images.
 *
 * @param options drop eligibility and callbacks for attaching and focusing
 * @returns the drag highlight state and event handlers
 */
export function useImageDrop({
  canDrop,
  onAttachImages,
  onFocusInput,
}: {
  canDrop: boolean;
  onAttachImages: (files: readonly File[]) => void;
  onFocusInput: () => void;
}): ImageDropState {
  const dragDepthRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);

  // Clear any active drop highlight when the target can no longer accept images.
  useEffect(() => {
    if (!canDrop) {
      dragDepthRef.current = 0;
      setIsDragOver(false);
    }
  }, [canDrop]);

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
   * Attaches supported dropped images and leaves non-raster drops to the message box.
   *
   * @param event the drop event on the composer surface
   */
  const onDropCapture = (event: DragEvent<HTMLElement>) => {
    // Reset the drag indicator even if the drop is ignored.
    dragDepthRef.current = 0;
    setIsDragOver(false);

    // Let non-file drops behave normally.
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!hasDraggedFiles(event) && files.length === 0) {
      return;
    }

    // Let drops with no supported raster images fall through to the message box.
    const supported = files.filter(isSupportedDroppedImage);
    if (supported.length === 0) {
      return;
    }

    // Always block the message box from reading raster image bytes as text.
    // Mixed drops attach only the supported images and skip the other files.
    event.preventDefault();
    if (!canDrop) {
      return;
    }
    onAttachImages(supported);
    onFocusInput();
  };

  /**
   * Absorbs file drops that land outside the message box after dragover accepted them.
   *
   * @param event the bubbled drop event on the composer surface
   */
  const onDrop = (event: DragEvent<HTMLElement>) => {
    if (event.defaultPrevented) {
      return;
    }
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (canDrop && (hasDraggedFiles(event) || files.length > 0)) {
      event.preventDefault();
    }
  };

  return {
    isDragOver,
    handlers: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDropCapture,
      onDrop,
    },
  };
}
