import {
  cleanUpScene,
  createSceneObject,
  getGridConfig,
  imageAssetPaths,
  initScene,
  setGridConfig as setSceneGridConfig,
} from "@repo/scene";
import type { GridType } from "@repo/sharedTypes";
import { useEffect, useRef } from "react";
import {
  type RadioButtonOption,
  RadioButtons,
} from "../components/radioButtons";
import { usePaletteDrag } from "../hooks/usePaletteDrag";
import { useSceneData } from "../hooks/useSceneData";
import styles from "./tabletopScene.module.css";

const gridTypeOptions: RadioButtonOption<GridType>[] = [
  { label: "Square", value: "square" },
  { label: "Flat-Top Hex", value: "hexFlat" },
  { label: "Pointy-Top Hex", value: "hexPointy" },
];

const objectOptions: { label: string; imagePath: string }[] = [
  { label: "Person", imagePath: imageAssetPaths.person },
  { label: "Circle", imagePath: imageAssetPaths.circle },
  { label: "Small circle", imagePath: imageAssetPaths.circleSmall },
];

export const TabletopScene = () => {
  const sceneContainerRef = useRef<HTMLDivElement>(null);

  const sceneLifecycle = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    let cancelled = false;

    sceneLifecycle.current = sceneLifecycle.current
      .then(async () => {
        if (cancelled) return;
        await initScene(container);
      })
      .catch((error) => {
        console.error("Failed to initialize the tabletop scene", error);
      });

    return () => {
      cancelled = true;
      sceneLifecycle.current = sceneLifecycle.current
        .then(() => {
          cleanUpScene();
        })
        .catch((error) => {
          console.error("Failed to clean up the tabletop scene", error);
        });
    };
  }, []);

  const gridConfig = useSceneData("gridConfigChanged", getGridConfig);

  const handleGridTypeChange = (value: GridType) => {
    setSceneGridConfig({ ...gridConfig, gridType: value });
  };

  const isOverScene = (clientX: number, clientY: number) => {
    const container = sceneContainerRef.current;
    return (
      !!container &&
      container.contains(document.elementFromPoint(clientX, clientY))
    );
  };

  const { ghostRef, startDrag, moveDrag, endDrag, cancelDrag } = usePaletteDrag(
    {
      isDropTarget: isOverScene,
      onDrop: createSceneObject,
    },
  );

  return (
    <div className={styles.pageContainer}>
      <div className={styles.sidebarContainer}>
        <RadioButtons
          name="gridType"
          options={gridTypeOptions}
          value={gridConfig.gridType}
          onChange={handleGridTypeChange}
        />
        <div className={styles.objectPalette}>
          {objectOptions.map((option) => (
            <img
              key={option.imagePath}
              className={styles.objectIcon}
              src={option.imagePath}
              alt={option.label}
              title={option.label}
              // img elements are natively draggable by default; without this,
              // the browser starts a native drag on pointer move, cancelling
              // our pointer-driven drag.
              draggable={false}
              onPointerDown={(event) => startDrag(event, option.imagePath)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={cancelDrag}
            />
          ))}
        </div>
      </div>
      <section
        ref={sceneContainerRef}
        className={styles.pixiContainer}
        aria-label="Tabletop scene"
      />
      <img ref={ghostRef} className={styles.dragGhost} alt="" />
    </div>
  );
};
