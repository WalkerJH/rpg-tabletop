import { useNavigate } from "@solidjs/router";
import styles from "./home.module.css";

export const Home = () => {
  const navigate = useNavigate();

  const startSession = () => {
    navigate(`/session/${crypto.randomUUID()}`);
  };

  return (
    <main class={styles.root}>
      <section class={styles.card}>
        <h1>Quick Tabletop</h1>
        <button class={styles.button} onClick={startSession} type="button">
          Start session
        </button>
      </section>
    </main>
  );
};
