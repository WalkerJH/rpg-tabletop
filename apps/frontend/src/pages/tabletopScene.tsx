import { ClientWebsocketManager } from "@repo/network";
import { imageAssetPaths, sceneCommands, sceneSnapshots } from "@repo/scene";
import type {
  ClientSceneEvent,
  GridType,
  ServerEvent,
} from "@repo/sharedTypes";
import { sanitizeServerEvent } from "@repo/validation";
import { useRef, useState } from "react";
import { Button } from "../components/button";
import { ObjectPalette } from "../components/objectPalette";
import {
  type RadioButtonOption,
  RadioButtons,
} from "../components/radioButtons";
import { TextInput } from "../components/textInput";
import { useChatLog } from "../hooks/useChatLog";
import { useSceneData } from "../hooks/useSceneData";
import { useSceneLifecycle } from "../hooks/useSceneLifecycle";
import { networking } from "../networking";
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

const getClientIdFromEvent = (event: ServerEvent): string | null =>
  event.type === "welcome" ? event.clientId : null;

export const TabletopScene = () => {
  const sceneContainerRef = useRef<HTMLDivElement>(null);
  const websocketManagerRef = useRef(
    new ClientWebsocketManager<ServerEvent, ClientSceneEvent>({
      serverUrl: networking.defaultServerUrl,
      reconnectBaseDelayMs: networking.reconnectBaseDelayMs,
      reconnectMaxDelayMs: networking.reconnectMaxDelayMs,
      outboxLimit: networking.outboxLimit,
      inboundEventBufferLimit: networking.inboundEventBufferLimit,
      parseServerEvent: sanitizeServerEvent,
      getClientIdFromEvent,
    }),
  );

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

  const [chatContent, setChat] = useState("");
  const chatLog = useChatLog(websocketManagerRef);

  const sendChatMessage = () => {
    setChat("");
    websocketManagerRef.current.send({
      type: "chat",
      content: chatContent,
    });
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
        <div style={{ display: "flex", gap: "1rem" }}>
          <TextInput
            value={chatContent}
            onChange={(e) => setChat(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                sendChatMessage();
              }
            }}
          />
          <Button onClick={sendChatMessage}>Send</Button>
        </div>
        <ul>
          {chatLog.map((message) => (
            <li key={message.id}>
              <div>{message.senderId}</div>
              <div>{message.content}</div>
            </li>
          ))}
        </ul>
      </div>
      <section
        ref={sceneContainerRef}
        className={styles.pixiContainer}
        aria-label="Tabletop scene"
      />
    </div>
  );
};
