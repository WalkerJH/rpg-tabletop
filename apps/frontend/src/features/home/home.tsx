import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../designSystem/button";
import { TextInput } from "../../designSystem/textInput";

export const Home = () => {
  const navigate = useNavigate();
  const [joinSessionId, setJoinSessionId] = useState("");

  const createSession = async () => {
    try {
      const response = await fetch("/api/sessions/create");
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      const { sessionId } = (await response.json()) as { sessionId: string };
      navigate(`/scene/${sessionId}`);
    } catch (error) {
      console.error("Failed to create a session", error);
    }
  };

  const joinSession = () => {
    const sessionId = joinSessionId.trim();
    if (sessionId) {
      navigate(`/scene/${sessionId}`);
    }
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "2rem",
      }}
    >
      <h1>Welcome</h1>

      <Link to="/auth/create">Create Account</Link>

      <Link to="/auth/login">Log In</Link>

      <Button onClick={createSession}>Create Session</Button>

      <div style={{ display: "flex", alignItems: "flex-end", gap: "1rem" }}>
        <TextInput
          label="Session ID"
          value={joinSessionId}
          onChange={(e) => setJoinSessionId(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              joinSession();
            }
          }}
        />
        <Button onClick={joinSession}>Join</Button>
      </div>
    </div>
  );
};
