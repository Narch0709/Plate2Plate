import useTick from "../hooks/useTick";

export default function TravelEstimate({ track }) {
  const now = useTick(15000);
  if (!track?.last_update) return <p className="text-sm">Waiting for a location update.</p>;
  const time = new Date(track.last_update);
  return <div className="mt-2 text-sm">
    <p>Last location at {time.toLocaleTimeString()}</p>
    {now - time > 120000 ? <p className="text-danger">Location out of date. Arrival estimate paused.</p> :
      track.distance_km != null && <p>{track.distance_km} km straight line
        {track.eta_minutes != null && " / about " + track.eta_minutes + " min at 25 km/h, excluding traffic"}
      </p>}
  </div>;
}
