import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Home from "./pages/Home";
import GameRoom from "./pages/GameRoom";
import JoinGame from "./pages/JoinGame";
import CreateGame from "./pages/CreateGame";
import GamePreview from "./pages/GamePreview";
import CreateRoom from "./pages/CreateRoom";
import RoleReveal from "./pages/RoleReveal";
import Credits from "./pages/Credits";
import Night from "./pages/Night";
import Morning from "./pages/Morning";
import Voting from "./pages/Voting";
import VoteResults from "./pages/VoteResults";
import GameOver from "./pages/GameOver";
import GameInfo from "./pages/GameInfo";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<CreateGame />} />
        <Route path="/preview" element={<GamePreview />} />
        <Route path="/create-room" element={<CreateRoom />} />
        <Route path="/join" element={<JoinGame />} />
        <Route path="/room/:code" element={<GameRoom />} />
        <Route path="/role/:code" element={<RoleReveal />} />
        <Route path="/night/:code" element={<Night />} />
        <Route path="/morning/:code" element={<Morning />} />
        <Route path="/vote/:code" element={<Voting />} />
        <Route path="/vote-results/:code" element={<VoteResults />} />
        <Route path="/gameover/:code" element={<GameOver />} />
        <Route path="/credits" element={<Credits />} />
        <Route path="/info" element={<GameInfo />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;