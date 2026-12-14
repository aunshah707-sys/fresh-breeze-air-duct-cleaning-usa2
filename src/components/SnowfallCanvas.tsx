import React, { useEffect, useRef } from 'react';
import { SNOWFALL_ENABLED } from '../utils/constants';
import { isSnowfallPeriodActive } from '../../lib/pricing';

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
  spriteIndex: number;
}

interface SnowfallCanvasProps {
  enabled?: boolean;
}

/**
 * Optimized single-layer seasonal snowfall canvas.
 * Pre-renders white and icy-blue snowflake sprites onto offscreen canvases once
 * so each animation frame avoids allocating per-flake radial gradients.
 * Automatically active through January 5, 2027 America/New_York and pauses
 * cleanly when hidden or on prefers-reduced-motion.
 */
export const SnowfallCanvas: React.FC<SnowfallCanvasProps> = ({
  enabled = SNOWFALL_ENABLED,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled || !isSnowfallPeriodActive(Date.now())) {
      return;
    }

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

    // Pre-render crisp offscreen snowflake sprites to eliminate per-frame gradient allocations
    const createSprite = (icyTint: boolean): HTMLCanvasElement | null => {
      const sprite = document.createElement('canvas');
      const size = 24;
      sprite.width = size;
      sprite.height = size;
      const sctx = sprite.getContext('2d');
      if (!sctx) return null;

      const half = size / 2;
      const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
      if (icyTint) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.72)');
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.6, 'rgba(240, 249, 255, 0.55)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }

      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(half, half, half, 0, Math.PI * 2);
      sctx.fill();
      return sprite;
    };

    const sprites = [createSprite(false), createSprite(true)];

    let animationFrameId: number | null = null;
    let resizeRafId: number | null = null;
    let isRunning = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let flakes: Snowflake[] = [];
    let lastTimestamp = 0;

    const getTargetFlakeCount = (viewportWidth: number) => {
      const saveData = Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
      const cores = navigator.hardwareConcurrency || 4;
      if (saveData || cores <= 2) {
        return viewportWidth < 768 ? 16 : 28;
      }
      return viewportWidth < 768 ? 24 : 44;
    };

    const createFlake = (randomY: boolean): Snowflake => {
      const radius = 1.4 + Math.random() * 2.1;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10 - Math.random() * 30,
        radius,
        speedY: 18 + Math.random() * 24,
        driftX: (Math.random() - 0.5) * 8,
        swayAmp: 10 + Math.random() * 16,
        swayFreq: 0.4 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.32 + Math.random() * 0.48,
        spriteIndex: Math.random() < 0.42 ? 1 : 0,
      };
    };

    const initFlakes = () => {
      const count = getTargetFlakeCount(width);
      flakes = Array.from({ length: count }, () => createFlake(true));
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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

    const scheduleResize = () => {
      if (resizeRafId !== null) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null;
        resizeCanvas();
      });
    };

    const renderFrame = (timestamp: number) => {
      if (!isRunning) return;

      if (!isSnowfallPeriodActive(Date.now())) {
        ctx.clearRect(0, 0, width, height);
        stopAnimation();
        return;
      }

      if (!lastTimestamp) {
        lastTimestamp = timestamp;
      }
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

        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 10) {
          flake.x = -10;
        } else if (flake.x < -10) {
          flake.x = width + 10;
        }

        const sprite = sprites[flake.spriteIndex];
        ctx.globalAlpha = flake.opacity;
        if (sprite) {
          const drawSize = flake.radius * 3.4;
          const halfDraw = drawSize * 0.5;
          ctx.drawImage(sprite, flake.x - halfDraw, flake.y - halfDraw, drawSize, drawSize);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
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

    window.addEventListener('resize', scheduleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery?.addEventListener('change', handleMotionChange);

    return () => {
      stopAnimation();
      if (resizeRafId !== null) window.cancelAnimationFrame(resizeRafId);
      window.removeEventListener('resize', scheduleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener('change', handleMotionChange);
    };
  }, [enabled]);

  if (!enabled || !isSnowfallPeriodActive(Date.now())) {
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
