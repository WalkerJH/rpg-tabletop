import { render } from "solid-js/web";
import App from "./app.tsx";
import "./main.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("root element not found");

render(() => <App />, rootEl);
