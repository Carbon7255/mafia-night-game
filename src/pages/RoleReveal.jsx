import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  doc,
  onSnapshot,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import { getPlayerId } from "../services/playerService";

const REVEAL_TIME = 10;

const roleInfo = {
  Detective: {
    team: "Town",
    icon: "🔎",
    color: "#3b82f6",
    ability: "Investigate one player every night.",
    rules: [
      "Vigilante appears Mafia.",
      "Godfather appears Town.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Doctor: {
    team: "Town",
    icon: "✚",
    color: "#22c55e",
    ability: "Protect one player from tonight's attack.",
    rules: [
      "You may protect yourself.",
      "You cannot protect the same player on consecutive nights.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Mayor: {
    team: "Town",
    icon: "★",
    color: "#3b82f6",
    ability: "Your vote counts as two votes.",
    rules: [
      "Use your influence carefully during voting.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Judge: {
    team: "Town",
    icon: "⚖",
    color: "#f59e0b",
    ability: "Choose at night whether to cancel tomorrow's execution.",
    rules: [
      "If you make no choice, the execution proceeds normally.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Vigilante: {
    team: "Town",
    icon: "➤",
    color: "#8b5cf6",
    ability: "Choose a possible target every night.",
    rules: [
      "Detective sees you as Mafia.",
      "If your attack kills Town, you permanently lose your killing power.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Bodyguard: {
    team: "Town",
    icon: "🛡",
    color: "#14b8a6",
    ability: "Protect one player every night.",
    rules: [
      "Your vest absorbs your first bullet.",
      "After losing your vest, you die when saving an attacked player.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Spy: {
    team: "Town",
    icon: "◉",
    color: "#06b6d4",
    ability: "Watch one player and learn who they visited.",
    rules: [
      "Your result is shown privately after the night.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  "Town Roleblocker": {
    team: "Town",
    icon: "✕",
    color: "#3b82f6",
    ability: "Block one player's night ability.",
    rules: [
      "You cannot target yourself.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Mafia: {
    team: "Mafia",
    icon: "◆",
    color: "#ef4444",
    ability: "Choose a target for tonight's possible kill.",
    rules: [
      "You cannot target another Mafia member.",
      "The Godfather decides whose target is used.",
    ],
    goal: "Equal or outnumber the remaining Town players.",
  },

  Godfather: {
    team: "Mafia",
    icon: "♛",
    color: "#dc2626",
    ability: "Choose who performs tonight's kill.",
    rules: [
      "You appear Town to the Detective.",
      "The selected killer's chosen target is attacked.",
    ],
    goal: "Equal or outnumber the remaining Town players.",
  },

  "Mafia Roleblocker": {
    team: "Mafia",
    icon: "✕",
    color: "#ef4444",
    ability: "Block one player's night ability.",
    rules: [
      "You cannot target another Mafia member.",
    ],
    goal: "Equal or outnumber the remaining Town players.",
  },

  Town: {
    team: "Town",
    icon: "●",
    color: "#3b82f6",
    ability: "Discuss, investigate, and vote during the day.",
    rules: [
      "You have no special night ability.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },
};

function RoleReveal() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [remaining, setRemaining] = useState(REVEAL_TIME);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (!snapshot.exists()) return;

      const roomData = snapshot.data();

      setRoom(roomData);

      const player = roomData.players.find(
        (item) => item.id === getPlayerId()
      );

      setCurrentPlayer(player || null);

      if (roomData.phase === "night") {
        navigate(`/night/${code}`);
      }
    });

    return () => unsubscribe();
  }, [code, navigate]);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!room || !currentPlayer) return;

    const isHost = room.hostId === currentPlayer.id;

    if (!isHost) return;

    const timer = setTimeout(async () => {
      const roomRef = doc(db, "rooms", code.toUpperCase());
      const snapshot = await getDoc(roomRef);

      if (!snapshot.exists()) return;

      const latestRoom = snapshot.data();

      if (latestRoom.phase !== "roleReveal") return;

      await updateDoc(roomRef, {
        phase: "night",
        nightStartedAt: Date.now(),
      });
    }, REVEAL_TIME * 1000);

    return () => clearTimeout(timer);
  }, [room, currentPlayer, code]);

  if (!currentPlayer) {
    return (
      <div className="page">
        <div className="game-card">
          <h1>Revealing Role...</h1>
        </div>
      </div>
    );
  }

  const info = roleInfo[currentPlayer.role] || {
    team: "Unknown",
    icon: "?",
    color: "#8b5cf6",
    ability: "Your role information will be revealed during the game.",
    rules: [],
    goal: "Complete your team's objective.",
  };

  return (
    <div className="page">
      <div className="game-card role-reveal-card">
        <div className="phase-row">
          <span className="phase-label">ROLE REVEAL</span>

          <span className="timer-badge">
            {remaining}s
          </span>
        </div>

        <p className="section-text">
          Keep your role secret.
        </p>

        <div
          className="role-display"
          style={{
            borderColor: info.color,
            boxShadow: `0 0 28px ${info.color}35`,
          }}
        >
          <div
            className="role-icon"
            style={{ color: info.color }}
          >
            {info.icon}
          </div>

          <p
            className="team-label"
            style={{ color: info.color }}
          >
            {info.team}
          </p>

          <h1 className="role-name">
            {currentPlayer.role}
          </h1>
        </div>

        <div className="info-card">
          <p className="info-heading">Ability</p>
          <p className="info-text">{info.ability}</p>
        </div>

        {info.rules.length > 0 && (
          <div className="info-card">
            <p className="info-heading">Rules</p>

            <div className="rule-list">
              {info.rules.map((rule) => (
                <p key={rule}>• {rule}</p>
              ))}
            </div>
          </div>
        )}

        <div className="info-card">
          <p className="info-heading">Goal</p>
          <p className="info-text">{info.goal}</p>
        </div>

        <p className="reveal-warning">
          The night begins automatically.
        </p>
      </div>
    </div>
  );
}

export default RoleReveal;