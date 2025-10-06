// components/SimulationControl/SimulationControl.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import styles from './SimulationControl.module.css';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import FastForwardIcon from '@mui/icons-material/FastForward';
import FastRewindIcon from '@mui/icons-material/FastRewind';

export default function SimulationControl({ 
  timeframes, 
  currentTimeframe, 
  onTimeframeChange,
  isSimulationMode 
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);
  const progressBarRef = useRef(null);

  // Sort timeframes by start time
  const sortedTimeframes = Object.keys(timeframes).sort((a, b) => {
    const aStart = parseInt(a.split('-')[0]);
    const bStart = parseInt(b.split('-')[0]);
    return aStart - bStart;
  });

  const currentIndex = sortedTimeframes.indexOf(currentTimeframe);
  const totalFrames = sortedTimeframes.length;

  // Update progress when timeframe changes
  useEffect(() => {
    if (currentIndex >= 0) {
      setProgress((currentIndex / (totalFrames - 1)) * 100);
    }
  }, [currentIndex, totalFrames]);

  // Handle playback
  useEffect(() => {
    if (isPlaying && currentIndex < totalFrames - 1) {
      const baseInterval = 2000; // 2 seconds per timeframe
      const adjustedInterval = baseInterval / playbackSpeed;
      
      intervalRef.current = setInterval(() => {
        const nextIndex = currentIndex + 1;
        if (nextIndex < totalFrames) {
          onTimeframeChange(sortedTimeframes[nextIndex]);
        } else {
          setIsPlaying(false);
        }
      }, adjustedInterval);
    } else {
      setIsPlaying(false);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, currentIndex, totalFrames, playbackSpeed, sortedTimeframes, onTimeframeChange]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleRestart = () => {
    setIsPlaying(false);
    onTimeframeChange(sortedTimeframes[0]);
  };

  const handleSkipForward = () => {
    const nextIndex = Math.min(currentIndex + 1, totalFrames - 1);
    onTimeframeChange(sortedTimeframes[nextIndex]);
  };

  const handleSkipBackward = () => {
    const prevIndex = Math.max(currentIndex - 1, 0);
    onTimeframeChange(sortedTimeframes[prevIndex]);
  };

  const handleProgressBarClick = (e) => {
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickPosition = (e.clientX - rect.left) / rect.width;
    const targetIndex = Math.round(clickPosition * (totalFrames - 1));
    const clampedIndex = Math.max(0, Math.min(targetIndex, totalFrames - 1));
    onTimeframeChange(sortedTimeframes[clampedIndex]);
  };

  const handleSpeedChange = (speed) => {
    setPlaybackSpeed(speed);
  };

  if (!isSimulationMode || sortedTimeframes.length === 0) return null;

  return (
    <div className={styles.container}>
      <div className={styles.controlsWrapper}>
        <div className={styles.playbackControls}>
          <button
            className={styles.controlButton}
            onClick={handleRestart}
            title="Restart"
          >
            <RestartAltIcon />
          </button>
          <button
            className={styles.controlButton}
            onClick={handleSkipBackward}
            title="Previous Timeframe"
          >
            <FastRewindIcon />
          </button>
          <button
            className={`${styles.controlButton} ${styles.playButton}`}
            onClick={handlePlayPause}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
          </button>
          <button
            className={styles.controlButton}
            onClick={handleSkipForward}
            title="Next Timeframe"
          >
            <FastForwardIcon />
          </button>
        </div>

        <div className={styles.progressSection}>
          <div 
            className={styles.progressBar}
            ref={progressBarRef}
            onClick={handleProgressBarClick}
          >
            <div 
              className={styles.progressFill}
              style={{ width: `${progress}%` }}
            />
            <div 
              className={styles.progressThumb}
              style={{ left: `${progress}%` }}
            />
          </div>
          <div className={styles.timeframeInfo}>
            <span className={styles.currentTime}>{currentTimeframe || '0-60'}</span>
            <span className={styles.separator}>/</span>
            <span className={styles.totalTime}>
              {sortedTimeframes[sortedTimeframes.length - 1] || ''}
            </span>
          </div>
        </div>

        <div className={styles.speedControls}>
          <span className={styles.speedLabel}>Speed:</span>
          <div className={styles.speedButtons}>
            {[1, 2, 4].map(speed => (
              <button
                key={speed}
                className={`${styles.speedButton} ${
                  playbackSpeed === speed ? styles.active : ''
                }`}
                onClick={() => handleSpeedChange(speed)}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}