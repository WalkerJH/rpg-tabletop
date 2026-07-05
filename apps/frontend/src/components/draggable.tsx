import type { Point } from "@repo/types";
import { createSignal, type JSX, onCleanup, onMount } from "solid-js";
import { WebUtils } from "../webUtils";
import styles from "./draggable.module.css";

export type DraggableProps = {
  children: JSX.Element;
  initialPosition: Point | null;
};

export const Draggable = (props: DraggableProps) => {
  const [position, setPosition] = createSignal(
    props.initialPosition ?? { x: 0, y: 0 },
  );

  const handleMove = (e: MouseEvent | TouchEvent) => {
    const clientX = WebUtils.isTouchEvent(e)
      ? (e.touches[0]?.clientX ?? 0)
      : e.clientX;
    const clientY = WebUtils.isTouchEvent(e)
      ? (e.touches[0]?.clientY ?? 0)
      : e.clientY;
    setPosition({ x: clientX, y: clientY });
  };

  onMount(() => {
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("touchmove", handleMove, { passive: true });
  });

  onCleanup(() => {
    window.removeEventListener("mousemove", handleMove);
    window.removeEventListener("touchmove", handleMove);
  });

  return (
    <div
      class={styles.root}
      style={{ left: `${position().x}px`, top: `${position().y}px` }}
    >
      {props.children}
    </div>
  );
};
