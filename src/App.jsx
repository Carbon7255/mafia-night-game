import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import GameRoom from "./pages/GameRoom";
import JoinGame from "./pages/JoinGame";
import CreateGame from "./pages/CreateGame";
import GamePreview from "./pages/GamePreview";
import CreateRoom from "./pages/CreateRoom";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/room/:code" element={<GameRoom />} />

        <Route path="/join" element={<JoinGame />} />

        <Route path="/create" element={<CreateGame />} />

        <Route path="/preview" element={<GamePreview />} />

        <Route path="/create-room" element={<CreateRoom />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;