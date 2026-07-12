import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { gameModes } from "../data/gameModes";


function CreateGame() {
    const [hostName, setHostName] = useState("");
    const navigate = useNavigate();
    const [maxPlayers, setMaxPlayers] = useState(8);
    const [gameMode, setGameMode] = useState("classic");
    const [extraRoles, setExtraRoles] = useState([]);
    const mode = gameModes[gameMode];
    const fixedRoles = mode.fixedRoles;

    async function createGame() {
        if (hostName.trim() === "") {
        alert("Please enter your name.");
        return;
    }



    const baseRoleCount = fixedRoles.length;

    if (baseRoleCount > maxPlayers) {
    alert("Too many fixed roles for this player count.");
    return;
    }

    if (baseRoleCount + extraRoles.length > maxPlayers) {
    alert("Too many roles selected for this player count.");
    return;
    }

    navigate("/preview", {
    state: {
        mode,
        maxPlayers,
        hostName,
        extraRoles,
    }
    });
    }

    function toggleOptionalRole(role) {

        if (extraRoles.includes(role.name)) {
            setExtraRoles(
            extraRoles.filter((r) => r !== role.name)
            );
            return;
        }


        // Check if this group has a limit
        if (role.limitGroup === "townSpecial" && maxPlayers === 10) {

            const alreadySelected = extraRoles.some(
            (selected) =>
                selected === "Spy" ||
                selected === "Town Roleblocker"
            );

            if (alreadySelected) {
            return;
            }
        }


        setExtraRoles([
            ...extraRoles,
            role.name,
        ]);
    }


    return (
        <div>
        <h1>Create Game</h1>

        <input
            type="text"
            placeholder="Your Name"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
        />

        <h3>Game Mode</h3>

            <select
            value={gameMode}
            onChange={(e) => setGameMode(e.target.value)}
            >
            {Object.keys(gameModes).map((modeKey) => (
                <option key={modeKey} value={modeKey}>
                {gameModes[modeKey].name}
                </option>
            ))}
            </select>

            <label>
                Max Players: {maxPlayers}
            </label>

            <input
                type="range"
                min="8"
                max="12"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
            />

            <h3>Fixed Roles</h3>

            {mode.fixedRoles.map((role) => (
            <div key={role}>
                <input
                type="checkbox"
                checked
                disabled
                />
                {role}
            </div>
            ))}


            <h3>Town Special Roles</h3>

            {mode.optionalRoles.town.map((role) => (
            <div key={role.name}>
                <input
                type="checkbox"
                disabled={maxPlayers < role.minPlayers}
                checked={extraRoles.includes(role.name)}
                onChange={() => toggleOptionalRole(role)}
                />

                {role.name}
            </div>
            ))}


            <h3>Mafia Special Roles</h3>

            {mode.optionalRoles.mafia.map((role) => (
            <div key={role.name}>
                <input
                type="checkbox"
                disabled={maxPlayers < role.minPlayers}
                checked={extraRoles.includes(role.name)}
                onChange={() => toggleOptionalRole(role)}
                />

                {role.name}
            </div>
            ))}

        <br />
        <br />

        <button onClick={createGame}>
            Create Room
        </button>
        </div>
    );
    }

export default CreateGame;