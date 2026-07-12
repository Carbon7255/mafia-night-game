import { useLocation, useNavigate } from "react-router-dom";
import { generateRoles } from "../services/roleService";


function GamePreview() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    mode,
    maxPlayers,
    hostName,
    extraRoles,
  } = location.state || {};


  if (!mode) {
    return (
      <div>
        <h2>No game setup found</h2>
      </div>
    );
  }


  const finalRoles = generateRoles(
    mode,
    maxPlayers,
    extraRoles
  );


  return (
    <div>

      <h1>Game Preview</h1>

      <h3>Game Mode</h3>
      <p>{mode.name}</p>


      <h3>Players</h3>
      <p>{maxPlayers}</p>


      <h3>Roles ({finalRoles.length})</h3>

      {finalRoles.map((role, index) => (
        <p key={index}>
          {role}
        </p>
      ))}


      <button onClick={() => navigate(-1)}>
        Back
      </button>


    <button
    onClick={() =>
        navigate("/create-room", {
        state: {
            mode,
            maxPlayers,
            hostName,
            finalRoles,
        }
        })
    }
    >
    Confirm & Create Room
    </button>


    </div>
  );
}

export default GamePreview;