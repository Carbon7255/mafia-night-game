import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const PHASE_ROUTES = {
  roleReveal: (code) => `/role/${code}`,
  night: (code) => `/night/${code}`,
  morning: (code) => `/morning/${code}`,
  voting: (code) => `/vote/${code}`,
  gameOver: (code) => `/gameover/${code}`,
};

// Keeps whichever phase page is mounted in sync with the room's actual
// phase. If it changes to something other than the page the player is
// currently on, redirect them there automatically. `currentPhase` is the
// phase this page represents, so it doesn't try to re-navigate to itself.
export function usePhaseSync(roomPhase, code, currentPhase) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!roomPhase || roomPhase === currentPhase) return;

    const routeFor = PHASE_ROUTES[roomPhase];

    if (routeFor) {
      navigate(routeFor(code));
    }
  }, [roomPhase, code, currentPhase, navigate]);
}
