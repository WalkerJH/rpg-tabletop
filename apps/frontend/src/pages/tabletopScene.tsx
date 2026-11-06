import {
  cleanUpScene,
  defaultGridConfig,
  initScene,
  sceneEvents,
  setGridConfig as setSceneGridConfig,
} from "@repo/scene";
import type { GridConfig, GridType } from "@repo/sharedTypes";
import { useEffect, useRef, useState } from "react";
import {
  type RadioButtonOption,
  RadioButtons,
} from "../components/radioButtons";
import styles from "./tabletopScene.module.css";

const gridTypeOptions: RadioButtonOption<GridType>[] = [
  { label: "Square", value: "square" },
  { label: "Flat-Top Hex", value: "hexFlat" },
  { label: "Pointy-Top Hex", value: "hexPointy" },
];

export const TabletopScene = () => {
  const sceneContainerRef = useRef<HTMLDivElement>(null);
  const [gridConfig, setGridConfig] = useState<GridConfig>(defaultGridConfig);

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

  useEffect(() => {
    // Pixi -> React: keep the UI in sync when the grid config changes for any
    // reason (e.g. another client changed it and the server broadcast it).
    return sceneEvents.on("gridConfigChanged", setGridConfig);
  }, []);

  // React -> Pixi: forward UI commands to the scene imperatively, without
  // flowing Pixi state through effects or props.
  const handleGridTypeChange = (value: GridType) => {
    const nextConfig = { ...gridConfig, gridType: value };
    setGridConfig(nextConfig);
    setSceneGridConfig(nextConfig);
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
      </div>
      <div ref={sceneContainerRef} className={styles.pixiContainer} />
    </div>
  );
};
