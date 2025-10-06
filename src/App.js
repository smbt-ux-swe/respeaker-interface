// App.js
import React, { useState, useEffect, useMemo } from 'react';
import styles from './App.module.css';
import LegendPanel from './components/LegendPanel/LegendPanel';
import GroupCircle from './components/GroupCircle/GroupCircle';
import RightPanel from './components/RightPanel/RightPanel';
import SimulationControl from './components/SimulationControl/SimulationControl';
import UseGroupData from './hooks/UseGroupData';
import { processSpeakerData } from './utils/SpeakerProcessors';

const API_CONFIG = {
  BASE_URL: 'http://localhost:4000/api/data',
  DATES_URL: 'http://localhost:4000/api/available-dates',
  POLL_INTERVAL: 3000,
  DATE_REFRESH_INTERVAL: 10000, // Check for new dates every 10 seconds
};

function App() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [availableDates, setAvailableDates] = useState([]);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [currentTimeframe, setCurrentTimeframe] = useState(null);

  // Stores lightweight reference for pinned data (not the whole snapshot)
  const [pinnedRef, setPinnedRef] = useState(null);

  const [isDateSwitching, setIsDateSwitching] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Fetch available dates from API
  useEffect(() => {
    async function fetchAvailableDates() {
      try {
        const response = await fetch(API_CONFIG.DATES_URL);
        const data = await response.json();
        if (data.dates && data.dates.length > 0) {
          setAvailableDates(data.dates);
          if (!selectedDate) {
            setSelectedDate(data.dates[0]);
          }
        }
      } catch (error) {
        console.error('Error fetching available dates:', error);
      }
    }

    fetchAvailableDates();
    const intervalId = setInterval(fetchAvailableDates, API_CONFIG.DATE_REFRESH_INTERVAL);
    return () => clearInterval(intervalId);
  }, [selectedDate]);

  const { data, topicColors, isLoading } = UseGroupData({
    ...API_CONFIG,
    DEFAULT_DATE: selectedDate || availableDates[0],
  });

  useEffect(() => {
    if (!isLoading && isInitialLoad) setIsInitialLoad(false);
  }, [isLoading, isInitialLoad]);

  const handleDateChange = (newDate) => {
    setIsDateSwitching(true);
    setSelectedDate(newDate);
    setCurrentTimeframe(null);
    setIsSimulationMode(false);
    setPinnedRef(null);
  };

  useEffect(() => {
    if (isDateSwitching && !isLoading && data && data.length > 0) {
      const t = setTimeout(() => setIsDateSwitching(false), 700);
      return () => clearTimeout(t);
    }
  }, [isLoading, data, isDateSwitching]);

  const allTimeframes = useMemo(() => {
    if (!data || data.length === 0) return {};
    return data[0]?.timeframes || {};
  }, [data]);

  useEffect(() => {
    if (data && data.length > 0 && !currentTimeframe) {
      const sorted = Object.keys(allTimeframes).sort((a, b) => {
        const aStart = parseInt(a.split('-')[0]);
        const bStart = parseInt(b.split('-')[0]);
        return aStart - bStart;
      });
      setCurrentTimeframe(sorted[sorted.length - 1] || null);
    }
  }, [data, allTimeframes, currentTimeframe]);

  // Slice data according to the current timeframe if in simulation mode
  const filteredData = useMemo(() => {
    if (!isSimulationMode || !currentTimeframe || !data) return data;
    return data.map((group) => {
      if (!group.timeframes) return group;
      const sorted = Object.keys(group.timeframes).sort((a, b) => {
        const aStart = parseInt(a.split('-')[0]);
        const bStart = parseInt(b.split('-')[0]);
        return aStart - bStart;
      });
      const idx = sorted.indexOf(currentTimeframe);
      if (idx === -1) return group;
      const tf = {};
      sorted.slice(0, idx + 1).forEach((k) => { tf[k] = group.timeframes[k]; });
      return { ...group, timeframes: tf };
    });
  }, [data, isSimulationMode, currentTimeframe]);

  // Handlers for group/speaker clicks
  const handleSpeakerClick = (speaker, groupId) => {
    setPinnedRef({ type: 'speaker', groupId, speakerId: speaker.speakerID });
  };

  const handleGroupClick = (group) => {
    setPinnedRef({ type: 'group', groupId: group.piId });
  };

  const handleClosePanel = () => setPinnedRef(null);

  const handleSimulationModeToggle = () => {
    setIsSimulationMode(!isSimulationMode);
    if (!isSimulationMode) {
      const sorted = Object.keys(allTimeframes).sort((a, b) => {
        const aStart = parseInt(a.split('-')[0]);
        const bStart = parseInt(b.split('-')[0]);
        return aStart - bStart;
      });
      setCurrentTimeframe(sorted[0] || null);
    }
  };

  const handleTimeframeChange = (timeframe) => setCurrentTimeframe(timeframe);

  const showLoadingOverlay = (isInitialLoad && isLoading) || isDateSwitching;

  // Resolve pinnedRef into the latest data (auto-updates on each frame)
  const resolvedPinnedData = useMemo(() => {
    if (!pinnedRef || !filteredData) return null;
    const group = filteredData.find(g => g.piId === pinnedRef.groupId);
    if (!group) return null;

    if (pinnedRef.type === 'group') {
      return { type: 'group', content: group, groupId: group.piId };
    }

    const sortedKeys = Object.keys(group.timeframes || {}).sort((a, b) => {
      const aStart = parseInt(a.split('-')[0], 10);
      const bStart = parseInt(b.split('-')[0], 10);
      return aStart - bStart;
    });

    const speakerDetails = processSpeakerData(
      group.speakers,
      group.timeframes,
      sortedKeys,
      topicColors
    );

    const speaker = speakerDetails.find(s => s.speakerID === pinnedRef.speakerId);
    if (!speaker) return null;

    return { type: 'speaker', content: speaker, groupId: group.piId };
  }, [pinnedRef, filteredData, topicColors, currentTimeframe]);

  return (
    <div className={styles.app}>
      <div className={styles.contentWrapper}>
        <LegendPanel
          topicColors={topicColors}
          date={selectedDate}
          availableDates={availableDates}
          onDateChange={handleDateChange}
          isSimulationMode={isSimulationMode}
          onSimulationModeToggle={handleSimulationModeToggle}
        />

        <div className={styles.mainSection}>
          {isSimulationMode && (
            <SimulationControl
              timeframes={allTimeframes}
              currentTimeframe={currentTimeframe}
              onTimeframeChange={handleTimeframeChange}
              isSimulationMode={isSimulationMode}
            />
          )}

          <div className={`${styles.mainContent} ${isSimulationMode ? styles.mainContentSim : ''}`}>
            {showLoadingOverlay && (
              <div className={styles.loadingOverlay}>
                <div className={styles.loader} />
                <div className={styles.loadingText}>Loading data...</div>
              </div>
            )}

            <div className={styles.groupsGrid}>
              {filteredData?.map((group, idx) => (
                <GroupCircle
                  key={`group-${group.piId}-${idx}`}
                  groupData={group}
                  topicColors={topicColors}
                  onSpeakerClick={(speaker) => handleSpeakerClick(speaker, group.piId)}
                  onGroupClick={handleGroupClick}
                  selectedData={resolvedPinnedData}
                />
              ))}
            </div>
          </div>
        </div>

        {resolvedPinnedData && <RightPanel data={resolvedPinnedData} onClose={handleClosePanel} />}
      </div>
    </div>
  );
}

export default App;
