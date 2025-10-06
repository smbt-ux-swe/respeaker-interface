import React, { useRef, useEffect, useState, useMemo } from 'react';
import styles from './GroupCircle.module.css';
import { EMOTICONS } from '../../constants';

/**
 * SpeakerCircle component - Renders an individual speaker circle
 * Positions are calculated as percentages for responsive design
 */
export default function SpeakerCircle({ 
  speaker, 
  index, 
  layoutConfig,
  onHover, 
  onClick 
}) {
  const circleRef = useRef(null);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);

  // Calculate responsive positions based on container size
  const angle = layoutConfig.SPEAKER_ANGLES[index] || 0;
  const rad = (angle * Math.PI) / 180;
  
  // Position as percentage of container - closer to center
  const centerX = 50;
  const centerY = 50;
  const offsetPercent = 30; // Closer to group circle
  
  const speakerX = centerX + offsetPercent * Math.cos(rad);
  const speakerY = centerY + offsetPercent * Math.sin(rad);
  
  // Label positioning - specific to each speaker
  let labelX = speakerX;
  let labelY = speakerY;
  
  useEffect(() => {
    const handleResize = () => setWindowHeight(window.innerHeight);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const labelOffset = useMemo(() => {
    const minOffset = 23;
    const maxOffset = 14;
    const minHeight = 600;
    const maxHeight = 1200;
    const h = window.innerHeight;
    const ratio = Math.min(Math.max((h - minHeight) / (maxHeight - minHeight), 0), 1);
    return minOffset + (maxOffset - minOffset) * ratio;
  }, [windowHeight]);
  
  if (index === 0) {
    // Top-left: label above
    labelY = speakerY - labelOffset;
  } else if (index === 1) {
    // Top-right: label below
    labelY = speakerY + labelOffset;
  } else if (index === 2) {
    // Bottom-right: label below
    labelY = speakerY + labelOffset;
  } else if (index === 3) {
    // Bottom-left: label above
    labelY = speakerY - labelOffset;
  }
  const handleClick = () => {
    onClick(speaker);
  };

  return (
    <>
      <div
        ref={circleRef}
        className={styles.speakerCircle}
        style={{
          top: `${speakerY}%`,
          left: `${speakerX}%`,
          transform: 'translate(-50%, -50%)',
          backgroundColor: speaker.color
        }}
        onClick={handleClick}
      >
        <div className={styles.emotionIcon}>
          {EMOTICONS[speaker.latestEmotion] || EMOTICONS.default}
        </div>
        <div className={styles.wordCount}>
          {speaker.totalWordCount}
        </div>
      </div>
      <div
        className={styles.speakerLabel}
        style={{
          top: `${labelY}%`,
          left: `${labelX}%`,
          transform: 'translate(-50%, -50%)'
        }}
      >
        {speaker.speakerID}
      </div>
    </>
  );
}