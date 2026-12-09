import { useEffect, useState } from 'react';

export interface LiveClockSnapshot {
  hours24: number;
  hours12: number;
  minutes: number;
  seconds: number;
  ampm: 'AM' | 'PM';
}

export function readSystemClock(date = new Date()): LiveClockSnapshot {
  const h24 = date.getHours();
  const h12 = h24 % 12 || 12;
  return {
    hours24: h24,
    hours12: h12,
    minutes: date.getMinutes(),
    seconds: date.getSeconds(),
    ampm: h24 >= 12 ? 'PM' : 'AM',
  };
}

/**
 * Live 1-second PC local time hook. Runs continuously even when Spotify is paused
 * so the Retro Alarm Clock Radio always matches the user's computer clock.
 */
export function useLiveClock(active = true): LiveClockSnapshot {
  const [clock, setClock] = useState<LiveClockSnapshot>(() => readSystemClock());

  useEffect(() => {
    if (!active) return;
    setClock(readSystemClock());
    const id = window.setInterval(() => {
      setClock(readSystemClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  return clock;
}
