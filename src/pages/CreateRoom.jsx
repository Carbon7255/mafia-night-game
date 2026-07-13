import { useLocation, useNavigate } from "react-router-dom";
import { createRoom } from "../services/roomService";
import { getPlayerId } from "../services/playerService";
import { useEffect } from "react";

function CreateRoom() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    maxPlayers,
    hostName,
    finalRoles,
    selectedSpecialRoles,
  } = location.state || {};

  useEffect(() => {
    async function create() {

      const code = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

      const playerId = getPlayerId();

      await createRoom(code, {
        hostName,
        maxPlayers,
        roles: {
          finalRoles,
        },
        selectedSpecialRoles: selectedSpecialRoles || [],
        hostId: playerId,
      });

      navigate(`/room/${code}`);

    }

    create();

  }, []);

  return (
    <div>
      <h1>Creating Room...</h1>
    </div>
  );
}

export default CreateRoom;