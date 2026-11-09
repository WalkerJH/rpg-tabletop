import { usePaletteDrag } from "../features/tabletopScene/hooks/usePaletteDrag";
import { WebUtils } from "../webUtils";
import styles from "./objectPalette.module.css";

export type ObjectOption = {
  label: string;
  imagePath: string;
};

export type ObjectPaletteProps = {
  options: readonly ObjectOption[];
  isDropTarget: (clientX: number, clientY: number) => boolean;
  onDrop: (imagePath: string, clientX: number, clientY: number) => void;
  className?: string;
};

export function ObjectPalette({
  options,
  isDropTarget,
  onDrop,
  className,
}: ObjectPaletteProps) {
  const { ghostRef, startDrag, moveDrag, endDrag, cancelDrag } = usePaletteDrag(
    {
      isDropTarget,
      onDrop,
    },
  );

  return (
    <div className={WebUtils.classes([styles.objectPalette, className])}>
      {options.map((option) => (
        <img
          key={option.imagePath}
          className={styles.objectIcon}
          src={option.imagePath}
          alt={option.label}
          title={option.label}
          // disable the browser's default drag-and-drop
          draggable={false}
          onPointerDown={(event) => startDrag(event, option.imagePath)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
        />
      ))}
      <img ref={ghostRef} className={styles.dragGhost} alt="" />
    </div>
  );
}
