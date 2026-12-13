import React, { useEffect, useRef } from 'react';
import { SNOWFALL_ENABLED, SNOWFALL_END_DATE } from '../utils/constants';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  icyTint: boolean;
}

interface SnowfallCanvasProps {
  enabled?: boolean;
}

export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({
  enabled = SNOWFALL_ENABLED,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Respect manual toggle and automatic expiry after January 5, 2027
    if (!enabled || Date.now() > SNOWFALL_END_DATE.getTime()) {
      return;
    }

    // Respect user reduced-motion preference
    const motionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    if (motionQuery?.matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId: number | null = null;
    let isRunning = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let lastTimestamp = 0;

    const getTargetFlakeCount = (viewportWidth: number) => {
      // ~25-30 snowflakes on mobile, ~50-60 snowflakes on desktop
      return viewportWidth < 768 ? 28 : 56;
    };

    const createFlake = (randomY: boolean): Snowflake => {
      const radius = 1.4 + Math.random() * 2.3; // small delicate snowflakes
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10 - Math.random() * 30,
        radius,
        speedY: 18 + Math.random() * 26, // px per second
        driftX: (Math.random() - 0.5) * 8, // subtle ambient horizontal breeze
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.32 + Math.random() * 0.5,
        icyTint: Math.random() < 0.42, // subtle icy-blue highlights
      };
    };

    const initFlakes = () => {
      const count = getTargetFlakeCount(width);
      flakes = Array.from({ length: count }, () => createFlake(true));
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getTargetFlakeCount(width);
      if (flakes.length === 0) {
        initFlakes();
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    };

    const renderFrame = (timestamp: number) => {
      if (!isRunning) return;

      if (!lastTimestamp) {
        lastTimestamp = timestamp;
      }
      // Clamp delta time so tab switches or frame hiccups don't jump flakes
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      ctx.clearRect(0, 0, width, height);
      const timeSec = timestamp * 0.001;

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];
        flake.y += flake.speedY * dt;
        const swayVelocity =
          Math.cos(timeSec * flake.swayFreq + flake.phase) * flake.swayAmp * 0.35;
        flake.x += (flake.driftX + swayVelocity) * dt;

        // Wrap around edges smoothly
        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 10) {
          flake.x = -10;
        } else if (flake.x < -10) {
          flake.x = width + 10;
        }

        // Draw crisp small snowflake with subtle icy-blue highlight
        ctx.save();
        ctx.globalAlpha = flake.opacity;

        if (flake.icyTint) {
          const grad = ctx.createRadialGradient(
            flake.x,
            flake.y,
            0,
            flake.x,
            flake.y,
            flake.radius * 1.9
          );
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.72)'); // icy-blue highlight
          grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(
            flake.x,
            flake.y,
            0,
            flake.x,
            flake.y,
            flake.radius * 1.5
          );
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          grad.addColorStop(0.65, 'rgba(240, 249, 255, 0.55)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    const startAnimation = () => {
      if (isRunning || document.hidden || motionQuery?.matches) return;
      isRunning = true;
      lastTimestamp = 0;
      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    const stopAnimation = () => {
      isRunning = false;
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        stopAnimation();
        ctx.clearRect(0, 0, width, height);
      } else {
        startAnimation();
      }
    };

    resizeCanvas();
    if (!document.hidden) {
      startAnimation();
    }

    window.addEventListener('resize', resizeCanvas, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery?.addEventListener('change', handleMotionChange);

    return () => {
      stopAnimation();
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener('change', handleMotionChange);
    };
  }, [enabled]);

  if (!enabled || Date.now() > SNOWFALL_END_DATE.getTime()) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[5]"
    />
  );
};
