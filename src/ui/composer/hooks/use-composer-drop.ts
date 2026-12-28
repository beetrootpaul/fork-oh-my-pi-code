// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Pasquale Convertini <pasqualeconvertini95@gmail.com>

import { useEffect, useRef, useState, type DragEvent, type RefObject } from "react";
import { extractDroppedImages, hasSupportedDropPayload } from "../helpers/drop-items";
import type { MessageInputHandle } from "../helpers/message-editor";

/**
 * Inputs needed by the composer drag-and-drop hook.
 */
export interface UseComposerDropOptions {
  // Whether the composer currently accepts dropped images.
  readonly canDrop: boolean;
  // Appends dropped image files to the active draft.
  readonly addImages: (files: readonly File[]) => void;
  // Message box focused after attaching dropped images.
  readonly inputRef: RefObject<MessageInputHandle | null>;
}

/**
 * Drag-over state and event handlers attached to the composer container.
 */
export interface ComposerDropState {
  // Whether a supported drag payload is currently hovering over the composer.
  readonly isDragOver: boolean;
  // Handles dragenter on the composer container.
  readonly onDragEnter: (event: DragEvent<HTMLDivElement>) => void;
  // Handles dragover on the composer container.
  readonly onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  // Handles dragleave on the composer container.
  readonly onDragLeave: () => void;
  // Handles drop on the composer container, before the message box does.
  readonly onDropCapture: (event: DragEvent<HTMLDivElement>) => void;
}

/**
 * Manages drag-and-drop highlighting and image attachment for the prompt composer.
 *
 * Tracks nested dragenter and dragleave events so moving over child controls does not flicker
 * the drop-target highlight, and keeps plain text drags untouched for the message box.
 *
 * @param options drop eligibility, draft attachment callback and message box ref
 * @returns drag-over state and container drag event handlers
 */
export function useComposerDrop({
  canDrop,
  addImages,
  inputRef,
}: UseComposerDropOptions): ComposerDropState {
  // Track nested dragenter/dragleave events so moving over child controls does not flicker the highlight.
  const dragDepthRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (!canDrop && isDragOver) {
      dragDepthRef.current = 0;
      setIsDragOver(false);
    }
  }, [canDrop, isDragOver]);

  // Accept file drags on the composer without intercepting plain text drags.
  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!canDrop || !hasSupportedDropPayload(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!canDrop || !hasSupportedDropPayload(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const onDragLeave = () => {
    if (dragDepthRef.current === 0) {
      return;
    }
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const onDropCapture = (event: DragEvent<HTMLDivElement>) => {
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (!canDrop || !hasSupportedDropPayload(event.dataTransfer)) {
      return;
    }

    // The message box inserts a dropped file as text, so claim every drop that has an image.
    const images = extractDroppedImages(event.dataTransfer);
    if (images.length === 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    addImages(images);
    inputRef.current?.focus();
  };

  return {
    isDragOver,
    onDragEnter,
    onDragOver,
    onDragLeave,
    onDropCapture,
  };
}
