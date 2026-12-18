import useTick from "../hooks/useTick";

export default function CodeTimer({code}) {
  const now = useTick(1000);
  const seconds = Math.ceil((Date.parse(code.expires_at) - now) / 1000);
  if (!(seconds > 0)) return <p role="status">Code expired. Generate a new code at pickup.</p>;
  return <>
    <p className="text-sm">Share only with the volunteer at handover.</p>
    <p className="my-2 font-mono text-3xl tracking-widest">{code.otp}</p>
    <p role="timer">Expires in {Math.floor(seconds / 60)}:{String(seconds%60).padStart(2,"0")}</p>
  </>;
}
