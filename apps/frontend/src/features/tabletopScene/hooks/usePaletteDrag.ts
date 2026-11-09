import { type PointerEvent, useRef } from "react";

type UsePaletteDragOptions = {
  /** Does a drop at these coordinates hit the drop target? */
  isDropTarget: (clientX: number, clientY: number) => boolean;
  /** Called on pointerup if the drop lands on the target. */
  onDrop: (imagePath: string, clientX: number, clientY: number) => void;
};

/**
 * Palette dragging via pointer events instead of native HTML5 DnD, which in
 * Chrome hijacks drops near the window edge into its side panel drop zone.
 *
 * Returns pointer handlers for the draggables and a ref for the ghost image,
 * which must be rendered once (invisible when no drag is running).
 */
export const usePaletteDrag = ({
  isDropTarget,
  onDrop,
}: UsePaletteDragOptions) => {
  const ghostRef = useRef<HTMLImageElement>(null);
  // Tracks the active drag; null when idle. Checking the pointer id keeps a
  // second simultaneous pointer (e.g. another finger) from hijacking it.
  const dragRef = useRef<{ imagePath: string; pointerId: number } | null>(null);

  const positionGhost = (clientX: number, clientY: number) => {
    const ghost = ghostRef.current;
    if (ghost) {
      ghost.style.left = `${clientX}px`;
      ghost.style.top = `${clientY}px`;
    }
  };

  const clearDrag = () => {
    dragRef.current = null;
    const ghost = ghostRef.current;
    if (ghost) {
      ghost.style.visibility = "hidden";
    }
  };

  const startDrag = (
    event: PointerEvent<HTMLImageElement>,
    imagePath: string,
  ) => {
    if (event.button !== 0 || dragRef.current) return;

    // Capture so events keep arriving when the cursor leaves the icon.
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { imagePath, pointerId: event.pointerId };
    const ghost = ghostRef.current;
    if (ghost) {
      // Hide until ready to prevent the previous image from showing up.
      ghost.style.visibility = "hidden";
      ghost.src = imagePath;
      positionGhost(event.clientX, event.clientY);
      ghost.decode().then(
        () => {
          // Only show the ghost if it's still the active image.
          if (dragRef.current?.imagePath === imagePath) {
            ghost.style.visibility = "visible";
          }
        },
        () => {
          // On a failed decode the ghost stays hidden but drag still works.
        },
      );
    }
  };

  const moveDrag = (event: PointerEvent<HTMLImageElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    positionGhost(event.clientX, event.clientY);
  };

  const endDrag = (event: PointerEvent<HTMLImageElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    clearDrag();

    if (isDropTarget(event.clientX, event.clientY)) {
      onDrop(drag.imagePath, event.clientX, event.clientY);
    }
  };

  return { ghostRef, startDrag, moveDrag, endDrag, cancelDrag: clearDrag };
};
