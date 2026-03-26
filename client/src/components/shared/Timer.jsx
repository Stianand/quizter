import { useState, useEffect, useRef } from 'react';
import { sounds } from '../../soundManager';

export default function Timer({ timeLimit, onExpire, running = true, size = 120 }) {
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(Date.now());
  const lastTickSecond = useRef(timeLimit + 1);

  useEffect(() => {
    setTimeLeft(timeLimit);
    startTimeRef.current = Date.now();
    lastTickSecond.current = timeLimit + 1;

    if (!running) return;

    intervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, timeLimit - elapsed);
      setTimeLeft(remaining);

      // Play tick once per second
      const currentSecond = Math.ceil(remaining);
      if (currentSecond < lastTickSecond.current && currentSecond > 0) {
        lastTickSecond.current = currentSecond;
        if (currentSecond <= 5) sounds.tickUrgent();
        else sounds.tick();
      }

      if (remaining <= 0) {
        clearInterval(intervalRef.current);
        onExpire?.();
      }
    }, 100);

    return () => clearInterval(intervalRef.current);
  }, [timeLimit, running]);

  const progress = timeLeft / timeLimit;
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  // Color: green -> yellow -> red
  let color = '#22c55e'; // green
  if (progress < 0.5) color = '#eab308'; // yellow
  if (progress < 0.25) color = '#ef4444'; // red

  const displayTime = Math.ceil(timeLeft);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="8"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.3s ease' }}
        />
      </svg>
      <span
        className="absolute text-2xl font-black"
        style={{ color, transition: 'color 0.3s ease' }}
      >
        {displayTime}
      </span>
    </div>
  );
}
