import type { SimplePoint } from "@repo/sharedTypes";
import { type ReactNode, useEffect, useState } from "react";
import { WebUtils } from "../webUtils";
import styles from "./draggable.module.css";

export type DraggableProps = {
  children: ReactNode;
  initialPosition: SimplePoint | null;
};

export const Draggable = ({ children, initialPosition }: DraggableProps) => {
  const [position, setPosition] = useState<SimplePoint>(
    initialPosition ?? { x: 0, y: 0 },
  );

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      const clientX = WebUtils.isTouchEvent(e)
        ? (e.touches[0]?.clientX ?? 0)
        : e.clientX;
      const clientY = WebUtils.isTouchEvent(e)
        ? (e.touches[0]?.clientY ?? 0)
        : e.clientY;
      setPosition({ x: clientX, y: clientY });
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("touchmove", handleMove, { passive: true });

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("touchmove", handleMove);
    };
  }, []);

  return (
    <div
      className={styles.root}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
    >
      {children}
    </div>
  );
};
