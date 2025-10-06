import React, { useState } from 'react';
import styles from './LegendPanel.module.css';
import { EMOTICONS } from '../../constants';
import { capitalize } from '../../utils/StringHelpers';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';

/**
 * LegendPanel component - Displays topic and emotion legends
 * Collapsible on smaller screens
 */
export default function LegendPanel({ topicColors, date }) {
  const [isExpanded, setIsExpanded] = useState(true);

  const emotionEntries = Object.entries(EMOTICONS).filter(
    ([key]) => key !== 'default'
  );

  return (
    <div className={`${styles.container} ${isExpanded ? styles.expanded : styles.collapsed}`}>
      <div className={styles.header}>
        <span className={styles.title}>ReSpeaker Interface</span>
        <button
          className={styles.toggleButton}
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? 'Collapse legend' : 'Expand legend'}
        >
          <span className="material-symbols-outlined">
          {isExpanded ? <KeyboardDoubleArrowLeftIcon /> : <KeyboardDoubleArrowRightIcon />}
          </span>
        </button>
      </div>

      {isExpanded && (
        <div className={styles.content}>
          <div className={styles.date}>Date: {date}</div>

          <div className={styles.legendBox}>
            <h5 className={styles.legendTitle}>Topic Legend</h5>
            <ul className={styles.legendList}>
              {Object.entries(topicColors).map(([topic, color]) => (
                <li key={topic} className={styles.legendItem}>
                  <div 
                    className={styles.colorCircle} 
                    style={{ backgroundColor: color }}
                  />
                  <span>{capitalize(topic)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.legendBox}>
            <h5 className={styles.legendTitle}>Emotion Legend</h5>
            <ul className={styles.legendList}>
              {emotionEntries.map(([emotion, icon]) => (
                <li key={emotion} className={styles.legendItem}>
                  <span className={styles.emotionIcon}>{icon}</span>
                  <span>{capitalize(emotion)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}