import { type PointerEvent, useRef } from "react";

type UsePaletteDragOptions = {
  /** Whether a drop at these browser coordinates lands on the drop target. */
  isDropTarget: (clientX: number, clientY: number) => boolean;
  /** Called with the dragged image and the drop coordinates on pointerup. */
  onDrop: (imagePath: string, clientX: number, clientY: number) => void;
};

/**
 * Pointer-events-based palette dragging instead of native HTML5 drag and
 * drop: a native drag session lets Chrome hijack drops near the window edge
 * into its side panel drop zone.
 *
 * Returns pointer handlers for the draggable elements and a ref for the drag
 * ghost image, which must be rendered once (it stays invisible while no drag
 * is in progress).
 */
export const usePaletteDrag = ({
  isDropTarget,
  onDrop,
}: UsePaletteDragOptions) => {
  const ghostRef = useRef<HTMLImageElement>(null);
  // Single source of truth for the drag: null when no drag is in progress.
  // The pointer id makes a second simultaneous pointer (e.g. another touch)
  // unable to hijack or end the drag.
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

    // Capture keeps the move/up events flowing to the icon even when the
    // cursor leaves the element.
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { imagePath, pointerId: event.pointerId };
    const ghost = ghostRef.current;
    if (ghost) {
      // Swapping `src` keeps painting the previous image until the new one
      // has been decoded, which would flash the previous drag's icon when
      // the drag starts. Keep the ghost hidden until the new image is ready.
      ghost.style.visibility = "hidden";
      ghost.src = imagePath;
      positionGhost(event.clientX, event.clientY);
      ghost.decode().then(
        () => {
          // The drag may already be over or replaced by another one by the
          // time decoding finishes; only show the ghost if it is still the
          // image of the drag in progress.
          if (dragRef.current?.imagePath === imagePath) {
            ghost.style.visibility = "visible";
          }
        },
        () => {
          // A failed decode leaves the ghost hidden instead of showing a
          // broken image; the drag itself still works.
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
