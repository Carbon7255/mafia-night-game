import { useEffect, useState } from "react";

function NightTimer({ seconds = 60, onFinish }) {

  const [time, setTime] = useState(seconds);


  useEffect(() => {

    if (time <= 0) {
      onFinish();
      return;
    }


    const timer = setTimeout(() => {
      setTime((prev) => prev - 1);
    }, 1000);


    return () => clearTimeout(timer);

  }, [time, onFinish]);


  return (
    <h2>
      Time Remaining: {time}s
    </h2>
  );

}

export default NightTimer;