import { ClientWebsocketManager } from "@repo/network";
import { imageAssetPaths, sceneCommands, sceneSnapshots } from "@repo/scene";
import type { GridType } from "@repo/sharedTypes";
import { useRef } from "react";
import { ObjectPalette } from "../components/objectPalette";
import {
  type RadioButtonOption,
  RadioButtons,
} from "../components/radioButtons";
import { useSceneData } from "../hooks/useSceneData";
import { useSceneLifecycle } from "../hooks/useSceneLifecycle";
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
  const websocketManagerRef = useRef(new ClientWebsocketManager());

  useSceneLifecycle(sceneContainerRef, websocketManagerRef);

  const gridConfig = useSceneData(
    "gridConfigChanged",
    sceneSnapshots.getGridConfig,
  );

  const handleGridTypeChange = (value: GridType) => {
    sceneCommands.setGridConfig({ ...gridConfig, gridType: value });
  };

  const isOverScene = (clientX: number, clientY: number) => {
    const container = sceneContainerRef.current;
    return (
      !!container &&
      container.contains(document.elementFromPoint(clientX, clientY))
    );
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.sidebarContainer}>
        <RadioButtons
          name="gridType"
          options={gridTypeOptions}
          value={gridConfig.gridType}
          onChange={handleGridTypeChange}
        />
        <ObjectPalette
          options={objectOptions}
          isDropTarget={isOverScene}
          onDrop={sceneCommands.createSceneObject}
        />
      </div>
      <section
        ref={sceneContainerRef}
        className={styles.pixiContainer}
        aria-label="Tabletop scene"
      />
    </div>
  );
};
