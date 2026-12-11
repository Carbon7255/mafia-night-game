import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";
import "./editorial.css";
import "./polish.css";
import "./results.css";
import "./depth.css";
import "./motion.css";
import "./phases.css";
import "./interaction.css";
class Boundary extends React.Component<
  { children: React.ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="shell">
        <h1>Let’s reconnect.</h1>
        <p>Your seat and game state are saved on the server.</p>
        <button onClick={() => location.reload()}>Reload game</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Boundary>
      <App />
    </Boundary>
  </React.StrictMode>,
);
