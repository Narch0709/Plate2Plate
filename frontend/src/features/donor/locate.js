export function locate(gps, done, fail, limit = 15000) {
  let best, id;
  let active = true;
  const timer = setTimeout(() => finish(3), limit);

  function stop() {
    active = false;
    clearTimeout(timer);
    if (id != null) gps.clearWatch(id);
  }

  function finish(code) {
    if (!active) return;
    stop();
    if (best && code !== 1) done(best);
    else fail(code);
  }

  try {
    id = gps.watchPosition(({ coords }) => {
      if (!active) return;
      const { latitude, longitude, accuracy } = coords;
      if (![latitude, longitude, accuracy].every(Number.isFinite) ||
          Math.abs(latitude)>90 || Math.abs(longitude)>180 || accuracy<0) return;
      if (!best || accuracy < best.accuracy) best = { latitude, longitude, accuracy };
      if (accuracy <= 25) finish();
    }, error => {
      if (error.code !== 2) finish(error.code);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: limit });
  } catch {
    finish(2);
  }
  return stop;
}
