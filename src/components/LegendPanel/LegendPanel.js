// components/LegendPanel/LegendPanel.js
import React, { useState } from 'react';
import styles from './LegendPanel.module.css';
import { EMOTICONS } from '../../constants';
import { capitalize } from '../../utils/StringHelpers';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

/**
 * LegendPanel component - Displays topic and emotion legends, simulation mode toggle, and date selector
 * Collapsible on smaller screens
 */
export default function LegendPanel({ 
  topicColors, 
  date,
  availableDates = [],
  onDateChange,
  isSimulationMode,
  onSimulationModeToggle
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDateDropdown, setShowDateDropdown] = useState(false);

  const emotionEntries = Object.entries(EMOTICONS).filter(
    ([key]) => key !== 'default'
  );

  const handleDateSelect = (selectedDate) => {
    onDateChange(selectedDate);
    setShowDateDropdown(false);
  };

  return (
    <div className={`${styles.container} ${isExpanded ? styles.expanded : styles.collapsed}`}>
      <div className={styles.header}>
        <span className={styles.title}>ReSpeaker Interface</span>
        <button
          className={styles.toggleButton}
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? 'Collapse legend' : 'Expand legend'}
        >
          {isExpanded ? <KeyboardDoubleArrowLeftIcon /> : <KeyboardDoubleArrowRightIcon />}
        </button>
      </div>

      {isExpanded && (
        <div className={styles.content}>
          {/* Date Selector */}
          <div className={styles.dateSelector}>
            <div className={styles.dateSelectorHeader}>
              <CalendarMonthIcon className={styles.calendarIcon} />
            </div>
            <div className={styles.dateDropdown}>
              <button
                className={styles.dateButton}
                onClick={() => setShowDateDropdown(!showDateDropdown)}
              >
                {date}
                <span className={styles.dropdownArrow}>▼</span>
              </button>
              {showDateDropdown && (
                <div className={styles.dateDropdownMenu}>
                  {availableDates.map((availableDate) => (
                    <button
                      key={availableDate}
                      className={`${styles.dateOption} ${
                        availableDate === date ? styles.selected : ''
                      }`}
                      onClick={() => handleDateSelect(availableDate)}
                    >
                      {availableDate}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

         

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
          <div className={styles.simulationToggle}>
          <span className={styles.toggleLabel}>Simulation Mode</span>
          <label className={styles.switch}>
            <input
              type="checkbox"
              checked={isSimulationMode}
              onChange={onSimulationModeToggle}
            />
            <span className={styles.slider}></span>
          </label>
        </div>

        </div>
        
      )}
    </div>
  );
}