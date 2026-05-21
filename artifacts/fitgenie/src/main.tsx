import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

(window as Window & { __BASE_URL__?: string }).__BASE_URL__ =
  import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

createRoot(document.getElementById("root")!).render(<App />);
