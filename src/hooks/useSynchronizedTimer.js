import {
  useEffect,
  useRef,
  useState,
} from "react";

function timestampToMillis(value) {
  if (!value) return null;

  if (typeof value === "number") {
    return value;
  }

  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value.seconds === "number") {
    return (
      value.seconds * 1000 +
      Math.floor(
        (value.nanoseconds || 0) /
          1000000
      )
    );
  }

  return null;
}

export function useSynchronizedTimer({
  startedAt,
  durationSeconds,
  enabled = true,
  shouldFinish = false,
  onFinish,
}) {
  const [remaining, setRemaining] =
    useState(durationSeconds);

  const finishCallbackRef =
    useRef(onFinish);

  useEffect(() => {
    finishCallbackRef.current =
      onFinish;
  }, [onFinish]);

  const startedAtMillis =
    timestampToMillis(startedAt);

  useEffect(() => {
    if (
      !enabled ||
      !startedAtMillis
    ) {
      setRemaining(durationSeconds);
      return;
    }

    function updateRemaining() {
      const elapsedSeconds =
        Math.floor(
          (
            Date.now() -
            startedAtMillis
          ) / 1000
        );

      setRemaining(
        Math.max(
          0,
          durationSeconds -
            elapsedSeconds
        )
      );
    }

    updateRemaining();

    const interval = setInterval(
      updateRemaining,
      250
    );

    return () =>
      clearInterval(interval);
  }, [
    enabled,
    startedAtMillis,
    durationSeconds,
  ]);

  useEffect(() => {
    if (
      !enabled ||
      !shouldFinish ||
      !startedAtMillis
    ) {
      return;
    }

    const elapsed =
      Date.now() -
      startedAtMillis;

    const delay = Math.max(
      0,
      durationSeconds * 1000 -
        elapsed
    );

    const timer = setTimeout(
      async () => {
        try {
          await finishCallbackRef.current?.();
        } catch (error) {
          console.error(
            "Phase timer completion failed:",
            error
          );
        }
      },
      delay
    );

    return () =>
      clearTimeout(timer);
  }, [
    enabled,
    shouldFinish,
    startedAtMillis,
    durationSeconds,
  ]);

  return remaining;
}
