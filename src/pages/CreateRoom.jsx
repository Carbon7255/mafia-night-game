import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";

import { createRoom } from "../services/roomService";
import { getPlayerId } from "../services/playerService";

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
      try {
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
          selectedSpecialRoles:
            selectedSpecialRoles || [],
          hostId: playerId,
        });

        navigate(`/room/${code}`);
      } catch (error) {
        console.error(error);
        navigate("/");
      }
    }

    create();
  }, [
    hostName,
    maxPlayers,
    finalRoles,
    selectedSpecialRoles,
    navigate,
  ]);

  return (
    <div className="page">
      <div className="game-card create-room-card">
        <div className="create-room-icon">
          <div className="loading-spinner" />
        </div>

        <h1>Creating Room</h1>

        <p className="section-text">
          Setting up your Mafia Night game.
        </p>

        <div className="create-room-status">
          <div className="status-line">
            <span className="status-dot active-dot" />
            <span>Generating room code</span>
          </div>

          <div className="status-line">
            <span className="status-dot active-dot" />
            <span>Preparing players</span>
          </div>

          <div className="status-line">
            <span className="status-dot active-dot" />
            <span>Saving game settings</span>
          </div>
        </div>

        <p className="create-room-message">
          Please keep this page open.
        </p>
      </div>
    </div>
  );
}

export default CreateRoom;