import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import GameRoom from "./pages/GameRoom";
import JoinGame from "./pages/JoinGame";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/room/:code" element={<GameRoom />} />

        <Route path="/join" element={<JoinGame />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;