import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';

const VIDEO_SRC = '/videos/fresh-breeze-intro.mp4';
const POSTER_SRC = '/videos/fresh-breeze-intro-poster.webp';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const IntroVideoSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [videoLoaded, setVideoLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Preserve user's explicit pause and mute choices across scroll events
  const manualPauseRef = useRef(false);
  const userMutedPrefRef = useRef(true);
  const is50VisibleRef = useRef(false);
  const videoLoadedRef = useRef(false);

  const safePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = userMutedPrefRef.current;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback to muted playback if browser blocks unmuted autoplay
        if (!video.muted) {
          video.muted = true;
          userMutedPrefRef.current = true;
          setIsMuted(true);
          video.play().catch(() => {});
        }
      });
    }
  }, []);

  // Lazy-load video and manage 50% visibility autoplay/pause
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && !videoLoadedRef.current) {
          videoLoadedRef.current = true;
          setVideoLoaded(true);
          loadObserver.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const playbackObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        const nowHalfVisible = entry.intersectionRatio >= 0.5;
        is50VisibleRef.current = nowHalfVisible;

        if (nowHalfVisible) {
          if (!videoLoadedRef.current) {
            videoLoadedRef.current = true;
            setVideoLoaded(true);
          }
          if (!manualPauseRef.current && !document.hidden) {
            // Defer one tick if src was just attached so browser binds media
            setTimeout(() => {
              if (is50VisibleRef.current && !manualPauseRef.current && !document.hidden) {
                safePlay();
              }
            }, 60);
          }
        } else {
          const video = videoRef.current;
          if (video && !video.paused) {
            video.pause();
          }
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75] }
    );

    loadObserver.observe(section);
    playbackObserver.observe(section);

    const handleVisibilityChange = () => {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) {
        if (!video.paused) {
          video.pause();
        }
      } else if (is50VisibleRef.current && !manualPauseRef.current) {
        safePlay();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      loadObserver.disconnect();
      playbackObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [safePlay]);

  // Listen to fullscreen state changes
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element | null })
          .webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl));
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!videoLoadedRef.current) {
      videoLoadedRef.current = true;
      setVideoLoaded(true);
    }

    if (video.paused || video.ended) {
      manualPauseRef.current = false;
      setTimeout(() => safePlay(), 20);
    } else {
      manualPauseRef.current = true;
      video.pause();
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    userMutedPrefRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused && !manualPauseRef.current) {
        safePlay();
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = parseFloat(e.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current && Number.isFinite(nextTime)) {
      videoRef.current.currentTime = nextTime;
    }
  };

  const handleToggleFullscreen = () => {
    const container = playerContainerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;

    if (!container) return;

    const fsDoc = document as unknown as {
      fullscreenElement?: Element | null;
      webkitFullscreenElement?: Element | null;
      exitFullscreen?: () => Promise<void>;
      webkitExitFullscreen?: () => void;
    };

    if (fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement) {
      if (fsDoc.exitFullscreen) {
        fsDoc.exitFullscreen().catch(() => {});
      } else if (fsDoc.webkitExitFullscreen) {
        fsDoc.webkitExitFullscreen();
      }
      return;
    }

    const reqFs =
      container.requestFullscreen ||
      (container as unknown as { webkitRequestFullscreen?: () => Promise<void> })
        .webkitRequestFullscreen;

    if (reqFs) {
      Promise.resolve(reqFs.call(container)).catch(() => {
        if (video?.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    } else if (video?.webkitEnterFullscreen) {
      // iPhone Safari native video fullscreen fallback
      video.webkitEnterFullscreen();
    }
  };

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <section
      ref={sectionRef}
      id="cleaning-process-video"
      aria-labelledby="intro-video-heading"
      className="relative py-8 sm:py-12 lg:py-16 overflow-hidden w-full max-w-full bg-gradient-to-b from-white via-sky-50/30 to-white dark:from-slate-950 dark:via-[#091427] dark:to-slate-950 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10 w-full max-w-full">
        {/* Heading & Subtitle */}
        <div className="mb-4 sm:mb-6 text-left">
          <h2
            id="intro-video-heading"
            className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-display"
          >
            See How We Clean Your Home
          </h2>
          <p className="mt-1 sm:mt-2 text-xs sm:text-base text-slate-600 dark:text-slate-300">
            Take a 30-second look inside our cleaning process.
          </p>
        </div>

        {/* Full-Width Responsive 16:9 Glass Video Container */}
        <div
          ref={playerContainerRef}
          className="relative w-full aspect-video rounded-[16px] overflow-hidden border border-slate-200/80 dark:border-white/15 bg-slate-950 shadow-[0_18px_45px_rgba(2,132,199,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] group"
        >
          <video
            ref={videoRef}
            src={videoLoaded ? VIDEO_SRC : undefined}
            poster={POSTER_SRC}
            preload="none"
            muted={isMuted}
            playsInline
            loop
            onClick={handleTogglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            aria-label="3D animation showing Fresh Breeze air duct, dryer vent, chimney, and HVAC cleaning process"
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Bottom Custom Control Bar */}
          <div
            className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-transparent px-3 sm:px-5 pt-6 pb-2.5 sm:pb-3.5 flex items-center gap-2.5 sm:gap-3.5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Play / Pause */}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-white/15 active:bg-white/25 transition-colors cursor-pointer shrink-0 focus-visible:outline-sky-400"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-current" />
              ) : (
                <Play className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-current" />
              )}
            </button>

            {/* Time Stamp */}
            <span className="text-[11px] sm:text-xs font-medium tabular-nums text-white/95 shrink-0 select-none">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            {/* Interactive Progress Scrubber */}
            <div className="relative grow flex items-center h-5">
              <div className="w-full h-1.5 rounded-full bg-white/30 overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-sky-400 rounded-full transition-[width] duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 30}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Seek video position"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            {/* Sound On / Off */}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute video sound' : 'Mute video sound'}
              title={isMuted ? 'Unmute sound' : 'Mute sound'}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-white/15 active:bg-white/25 transition-colors cursor-pointer shrink-0 focus-visible:outline-sky-400"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-sky-300" />
              )}
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-white/15 active:bg-white/25 transition-colors cursor-pointer shrink-0 focus-visible:outline-sky-400"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              ) : (
                <Maximize className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
