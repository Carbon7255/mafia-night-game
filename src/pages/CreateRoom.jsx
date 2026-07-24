import { useLocation, useNavigate } from "react-router-dom";
import {
  useEffect,
  useRef,
} from "react";

import { createRoom } from "../services/roomService";
import { getPlayerId } from "../services/playerService";

const DEFAULT_TIMERS = {
  roleReveal: 10,
  night: 60,
  discussion: 180,
  voting: 60,
  voteResults: 10,
};

function CreateRoom() {
  const location = useLocation();
  const navigate = useNavigate();

  const creationStartedRef =
    useRef(false);

  const {
    gameModeKey,
    maxPlayers,
    hostName,
    finalRoles,
    extraRoles,
    roleCounts,
    timers,
  } = location.state || {};

  useEffect(() => {
    if (
      creationStartedRef.current
    ) {
      return;
    }

    creationStartedRef.current = true;

    async function create() {
      try {
        if (
          !gameModeKey ||
          !hostName ||
          !maxPlayers ||
          !Array.isArray(finalRoles)
        ) {
          navigate("/create");
          return;
        }

        const code = Math.random()
          .toString(36)
          .substring(2, 8)
          .toUpperCase();

        const playerId =
          getPlayerId();

        await createRoom(code, {
          hostName,
          maxPlayers,

          gameMode:
            gameModeKey,

          roles: {
            finalRoles,
          },

          roleCounts:
            roleCounts || null,

          selectedSpecialRoles:
            extraRoles || [],

          timers:
            timers ||
            DEFAULT_TIMERS,

          hostId: playerId,
        });

        navigate(
          `/room/${code}`
        );
      } catch (error) {
        console.error(
          "Room creation failed:",
          error
        );

        navigate("/create");
      }
    }

    create();
  }, [
    gameModeKey,
    maxPlayers,
    hostName,
    finalRoles,
    extraRoles,
    roleCounts,
    timers,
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
            <span>
              Generating room code
            </span>
          </div>

          <div className="status-line">
            <span className="status-dot active-dot" />
            <span>
              Preparing players
            </span>
          </div>

          <div className="status-line">
            <span className="status-dot active-dot" />
            <span>
              Saving game settings
            </span>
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