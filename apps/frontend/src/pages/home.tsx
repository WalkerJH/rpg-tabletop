import { useNavigate } from "react-router-dom";
import styles from "./home.module.css";

export const Home = () => {
  const navigate = useNavigate();

  const startSession = () => {
    navigate(`/session/${crypto.randomUUID()}`);
  };

  return (
    <main className={styles.root}>
      <section className={styles.card}>
        <h1>Quick Tabletop</h1>
        <button className={styles.button} onClick={startSession} type="button">
          Start session
        </button>
      </section>
    </main>
  );
};
