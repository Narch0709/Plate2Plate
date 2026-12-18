import { useEffect, useState } from "react";
import { api } from "../api";

export default function useResource(path) {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ path, data }); })
      .catch(e => { if (!controller.signal.aborted) setResult({ path, error: e.message }); });
    return () => controller.abort();
  }, [path, version]);
  return { ...(result.path === path ? result : {}), reload: () => setVersion(v => v + 1) };
}
