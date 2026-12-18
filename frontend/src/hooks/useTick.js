import { useEffect, useState } from "react";

export default function useTick(ms = 30000) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
