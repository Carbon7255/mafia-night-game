import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";

import { db } from "../firebase";

function GameOver() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);

  useEffect(() => {
    const roomRef = doc(
      db,
      "rooms",
      code.toUpperCase()
    );

    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setRoom(snapshot.data());
        }
      }
    );

    return () => unsubscribe();
  }, [code]);

  if (!room) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  const mafiaWon = room.winner === "Mafia";

  return (
    <div className="page">
      <div className="game-card gameover-card">

        <div
          className={
            mafiaWon
              ? "winner-banner mafia-banner"
              : "winner-banner town-banner"
          }
        >

          <div className="winner-icon">
            {mafiaWon ? "◆" : "★"}
          </div>

          <h1>
            {room.winner} Wins!
          </h1>

          <p>
            The game has ended.
          </p>

        </div>

        <div className="section">

          <h2>Final Players</h2>

          <div className="final-player-list">

            {room.players.map((player) => (

              <div
                key={player.id}
                className="final-player-card"
              >

                <div>

                  <strong>
                    {player.name}
                  </strong>

                  <p>
                    {player.role}
                  </p>

                </div>

                <div
                  className={
                    player.alive
                      ? "alive-badge"
                      : "dead-badge"
                  }
                >
                  {player.alive
                    ? "Alive"
                    : "Dead"}
                </div>

              </div>

            ))}

          </div>

        </div>

      </div>
    </div>
  );
}

export default GameOver;