import { createRoot } from "react-dom/client";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { getAccessToken } from "@/lib/supabase-auth";
import App from "./App";
import "./index.css";

setAuthTokenGetter(getAccessToken);

createRoot(document.getElementById("root")!).render(<App />);
