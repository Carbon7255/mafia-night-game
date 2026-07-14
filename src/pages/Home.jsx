import { useNavigate } from "react-router-dom";


function Home() {
const navigate = useNavigate();


  return (
    <div>
      <h1>Mafia Night</h1>

      <br />
      <br />

      <button onClick={() => navigate("/create")}>
        Create Game
      </button>

      <button onClick={() => navigate("/join")}>
        Join Game
      </button>
      
      <button onClick={() => navigate("/credits")}>
        Credits
      </button>
    </div>
  );

}

export default Home;