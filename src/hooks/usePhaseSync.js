import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const PHASE_ROUTES = {
  roleReveal: (code) => `/role/${code}`,
  night: (code) => `/night/${code}`,
  morning: (code) => `/morning/${code}`,
  voting: (code) => `/vote/${code}`,
  voteResults: (code) => `/vote-results/${code}`,
  gameOver: (code) => `/gameover/${code}`,
};

export function usePhaseSync(
  roomPhase,
  code,
  currentPhase
) {
  const navigate = useNavigate();

  useEffect(() => {
    if (
      !roomPhase ||
      roomPhase === currentPhase
    ) {
      return;
    }

    const routeFor = PHASE_ROUTES[roomPhase];

    if (routeFor) {
      navigate(routeFor(code));
    }
  }, [
    roomPhase,
    code,
    currentPhase,
    navigate,
  ]);
}