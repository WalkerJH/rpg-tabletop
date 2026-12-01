import { ClientWebsocketManager } from "@repo/network";
import { imageAssetPaths, sceneCommands, sceneSnapshots } from "@repo/scene";
import type {
  ClientSceneEvent,
  GridType,
  ServerSceneEvent,
} from "@repo/sharedTypes";
import { sanitizeServerSceneEvent } from "@repo/validation";
import { useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "../../designSystem/button";
import { ObjectPalette } from "../../designSystem/objectPalette";
import {
  type RadioButtonOption,
  RadioButtons,
} from "../../designSystem/radioButtons";
import { TextInput } from "../../designSystem/textInput";
import { getSessionServerUrl, networking } from "../../networking";
import { useChatLog } from "./hooks/useChatLog";
import { useClientId } from "./hooks/useClientId";
import { useSceneData } from "./hooks/useSceneData";
import { useSceneLifecycle } from "./hooks/useSceneLifecycle";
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

const getClientIdFromEvent = (event: ServerSceneEvent): string | null =>
  event.type === "welcome" ? event.clientId : null;

export const TabletopScene = () => {
  // The route is /scene/:id, so the session ID is always present here;
  // the empty fallback only exists to satisfy the types.
  const { id: sessionId = "" } = useParams();
  const sceneContainerRef = useRef<HTMLDivElement>(null);
  const websocketManagerRef = useRef(
    new ClientWebsocketManager<ServerSceneEvent, ClientSceneEvent>({
      serverUrl: getSessionServerUrl(sessionId),
      reconnectBaseDelayMs: networking.reconnectBaseDelayMs,
      reconnectMaxDelayMs: networking.reconnectMaxDelayMs,
      outboxLimit: networking.outboxLimit,
      inboundEventBufferLimit: networking.inboundEventBufferLimit,
      parseServerSceneEvent: sanitizeServerSceneEvent,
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
  const clientId = useClientId(websocketManagerRef);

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
        <ul
          style={{
            border: "1px solid white",
            background: "black",
            height: "20rem",
            listStyleType: "none",
            overflowY: "auto",
            padding: "0",
          }}
        >
          {chatLog.map((message) => (
            <li
              key={message.id}
              style={
                message.senderId !== clientId
                  ? { textAlign: "right" }
                  : undefined
              }
            >
              {message.senderId !== clientId && (
                <div style={{ opacity: 0.5 }}>{message.senderId}</div>
              )}

              <div>{message.content}</div>
            </li>
          ))}
        </ul>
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
      </div>
      <section
        ref={sceneContainerRef}
        className={styles.pixiContainer}
        aria-label="Tabletop scene"
      />
    </div>
  );
};
