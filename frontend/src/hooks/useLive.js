import { useEffect, useRef } from "react";
import { getToken } from "../api";

const url = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/^http/, "ws");
const listeners = new Set();
let socket, timer;
const publish = event => listeners.forEach(listener => listener.current(event));

function connect() {
  const ws = new WebSocket(url + "/ws?token=" + encodeURIComponent(getToken()));
  socket = ws;
  ws.onopen = () => {
    if (ws === socket) publish({ type: "connected" });
  };
  ws.onmessage = ({ data }) => {
    if (ws !== socket) return;
    let event;
    try { event = JSON.parse(data); } catch { return; }
    publish(event);
  };
  ws.onclose = () => {
    if (ws !== socket) return;
    publish({ type: "offline" });
    timer = setTimeout(connect, 3000);
  };
}

export default function useLive(onMessage) {
  const handler = useRef(onMessage);
  useEffect(() => { handler.current = onMessage; });
  useEffect(() => {
    listeners.add(handler);
    if (listeners.size === 1) connect();
    return () => {
      listeners.delete(handler);
      if (!listeners.size) {
        clearTimeout(timer);
        socket?.close();
        socket = undefined;
      }
    };
  }, []);
}
