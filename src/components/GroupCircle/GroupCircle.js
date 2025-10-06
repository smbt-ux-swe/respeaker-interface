import React, { useState, useMemo } from 'react';
import styles from './GroupCircle.module.css';
import SpeakerCircle from './SpeakerCircle';
import { processSpeakerData } from '../../utils/SpeakerProcessors';

const LAYOUT_CONFIG = {
  SPEAKER_ANGLES: [-45, 45, 135, 225]
};

/**
 * GroupCircle component - Displays a group with its speakers arranged in a circle
 */
export default function GroupCircle({
  groupData,
  topicColors,
  onSpeakerHover,
  onSpeakerClick,
  onGroupHover,
  onGroupClick
}) {
  const [isHovered, setIsHovered] = useState(false);

  // Sort timeframe keys by start time
  const sortedTimeframeKeys = useMemo(() => {
    return Object.keys(groupData.timeframes).sort((a, b) => {
      const aStart = parseInt(a.split('-')[0]);
      const bStart = parseInt(b.split('-')[0]);
      return aStart - bStart;
    });
  }, [groupData.timeframes]);

  // Process speaker data with memoization
  const speakerDetails = useMemo(() => {
    return processSpeakerData(
      groupData.speakers,
      groupData.timeframes,
      sortedTimeframeKeys,
      topicColors
    );
  }, [groupData.speakers, groupData.timeframes, sortedTimeframeKeys, topicColors]);

  const handleContainerEnter = () => {
    setIsHovered(true);
  };

  const handleContainerLeave = () => {
    setIsHovered(false);
  };

  const handleGroupCircleClick = () => {
    onGroupClick(groupData);
  };

  return (
    <div className={`${styles.groupContainer} ${isHovered ? styles.hovered : ''}`}>
      <div 
        className={styles.groupCircle}
        onMouseEnter={handleContainerEnter}
        onMouseLeave={handleContainerLeave}
        onClick={handleGroupCircleClick}
      >
        <div className={styles.groupLabel}>Group {groupData.piId}</div>
      </div>

      {speakerDetails.map((speaker, index) => (
        <SpeakerCircle
          key={`speaker-${speaker.id}-${index}`}
          speaker={speaker}
          index={index}
          layoutConfig={LAYOUT_CONFIG}
          onHover={onSpeakerHover}
          onClick={onSpeakerClick}
        />
      ))}
    </div>
  );
}