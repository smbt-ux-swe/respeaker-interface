// App.js
import React, { useState, useEffect, useMemo, useRef } from 'react';
import styles from './App.module.css';
import LegendPanel from './components/LegendPanel/LegendPanel';
import GroupCircle from './components/GroupCircle/GroupCircle';
import RightPanel from './components/RightPanel/RightPanel';
import SimulationControl from './components/SimulationControl/SimulationControl';
import UseGroupData from './hooks/UseGroupData';

const API_CONFIG = {
  BASE_URL: 'http://localhost:4000/api/data',
  POLL_INTERVAL: 3000,
  DEFAULT_DATE: '2025-04-15',
  AVAILABLE_DATES: ['2025-04-17','2025-04-16','2025-04-15','2025-04-14','2025-04-12','2025-04-03','2025-04-02'],
};

function App() {
  const [selectedDate, setSelectedDate] = useState(API_CONFIG.DEFAULT_DATE);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [currentTimeframe, setCurrentTimeframe] = useState(null);
  const [pinnedData, setPinnedData] = useState(null);

  // 오버레이 제어용 상태
  const [isDateSwitching, setIsDateSwitching] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const { data, topicColors, isLoading } = UseGroupData({
    ...API_CONFIG,
    DEFAULT_DATE: selectedDate,
  });

  // 최초 로딩이 끝나면 초기 로딩 플래그 끄기 (폴링 중 isLoading에는 반응 X)
  useEffect(() => {
    if (!isLoading && isInitialLoad) setIsInitialLoad(false);
  }, [isLoading, isInitialLoad]);

  // 날짜 전환 → 오버레이 ON
  const handleDateChange = (newDate) => {
    setIsDateSwitching(true);
    setSelectedDate(newDate);
    setCurrentTimeframe(null);
    setIsSimulationMode(false);
    setPinnedData(null);
  };

  // 날짜 전환 오버레이는, 로딩이 끝났을 때만 OFF
  useEffect(() => {
    if (isDateSwitching && !isLoading && data && data.length > 0) {
      // 데이터가 실제로 들어오고 약간의 여유시간 후 오버레이 해제
      const t = setTimeout(() => setIsDateSwitching(false), 700);
      return () => clearTimeout(t);
    }
  }, [isLoading, data, isDateSwitching]);
  

  // 타임프레임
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

  const handleSpeakerClick = (speaker, groupId) => {
    setPinnedData({ type: 'speaker', content: speaker, groupId });
  };
  const handleGroupClick = (group) => {
    setPinnedData({ type: 'group', content: group, groupId: group.piId });
  };
  const handleClosePanel = () => setPinnedData(null);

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

  // 오버레이 노출 조건: "초기 로딩 중" 또는 "날짜 전환 중"
  const showLoadingOverlay = (isInitialLoad && isLoading) || isDateSwitching;

  return (
    <div className={styles.app}>
      <div className={styles.contentWrapper}>
        <LegendPanel
          topicColors={topicColors}
          date={selectedDate}
          availableDates={API_CONFIG.AVAILABLE_DATES}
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
                  selectedData={pinnedData}
                />
              ))}
            </div>
          </div>
        </div>

        {pinnedData && <RightPanel data={pinnedData} onClose={handleClosePanel} />}
      </div>
    </div>
  );
}

export default App;
