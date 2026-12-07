"use client";

import { useEffect } from "react";

function isEditable(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("input, textarea, [contenteditable='true']"));
}

/** Discourages ordinary copying of public content without breaking forms or accessibility. */
export function ContentProtection() {
  useEffect(() => {
    document.documentElement.dataset.contentProtection = "active";
    const preventCopy = (event: ClipboardEvent) => {
      if (!isEditable(event.target)) event.preventDefault();
    };
    const preventContextMenu = (event: MouseEvent) => {
      if (!isEditable(event.target)) event.preventDefault();
    };
    const preventDrag = (event: DragEvent) => {
      if (!isEditable(event.target)) event.preventDefault();
    };
    const preventSelection = (event: Event) => {
      if (!isEditable(event.target)) event.preventDefault();
    };
    const preventCopyShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && ["c", "x"].includes(event.key.toLowerCase()) && !isEditable(event.target)) event.preventDefault();
    };
    document.addEventListener("copy", preventCopy, true);
    document.addEventListener("cut", preventCopy, true);
    document.addEventListener("contextmenu", preventContextMenu, true);
    document.addEventListener("dragstart", preventDrag, true);
    document.addEventListener("selectstart", preventSelection, true);
    document.addEventListener("keydown", preventCopyShortcut, true);
    return () => {
      delete document.documentElement.dataset.contentProtection;
      document.removeEventListener("copy", preventCopy, true);
      document.removeEventListener("cut", preventCopy, true);
      document.removeEventListener("contextmenu", preventContextMenu, true);
      document.removeEventListener("dragstart", preventDrag, true);
      document.removeEventListener("selectstart", preventSelection, true);
      document.removeEventListener("keydown", preventCopyShortcut, true);
    };
  }, []);
  return null;
}
