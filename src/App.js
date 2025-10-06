import React, { useState } from 'react';
import styles from './App.module.css';
import LegendPanel from './components/LegendPanel/LegendPanel';
import GroupCircle from './components/GroupCircle/GroupCircle';
import RightPanel from './components/RightPanel/RightPanel';
import UseGroupData from './hooks/UseGroupData';

const API_CONFIG = {
  BASE_URL: 'http://localhost:4000/api/data',
  POLL_INTERVAL: 3000,
  DEFAULT_DATE: '2025-04-15'
};

function App() {
  const { data, topicColors, isLoading } = UseGroupData(API_CONFIG);
  const [hoveredData, setHoveredData] = useState(null);
  const [pinnedData, setPinnedData] = useState(null);

  const handleSpeakerHover = (speaker, groupId) => {
    if (!pinnedData) {
      setHoveredData(speaker ? { type: 'speaker', content: speaker, groupId } : null);
    }
  };

  const handleSpeakerClick = (speaker, groupId) => {
    setPinnedData({ type: 'speaker', content: speaker, groupId });
    setHoveredData(null);
  };

  const handleGroupHover = (group) => {
    if (!pinnedData) {
      setHoveredData(group ? { type: 'group', content: group, groupId: group.piId } : null);
    }
  };

  const handleGroupClick = (group) => {
    setPinnedData({ type: 'group', content: group, groupId: group.piId });
    setHoveredData(null);
  };

  const handleClosePanel = () => {
    setPinnedData(null);
    setHoveredData(null);
  };

  const displayData = pinnedData || hoveredData;

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <h2>Loading data...</h2>
      </div>
    );
  }

  return (
    <div className={styles.app}>
      <div className={styles.contentWrapper}>
        <LegendPanel 
          topicColors={topicColors} 
          date={API_CONFIG.DEFAULT_DATE} 
        />

        <div className={styles.mainContent}>
          <div className={styles.groupsGrid}>
            {data.map((group, idx) => (
              <GroupCircle
                key={`group-${group.piId}-${idx}`}
                groupData={group}
                topicColors={topicColors}
                onSpeakerHover={(speaker) => handleSpeakerHover(speaker, group.piId)}
                onSpeakerClick={(speaker) => handleSpeakerClick(speaker, group.piId)}
                onGroupHover={handleGroupHover}
                onGroupClick={handleGroupClick}
              />
            ))}
          </div>
        </div>

        {displayData && (
          <RightPanel 
            data={displayData}
            onClose={handleClosePanel}
          />
        )}
      </div>
    </div>
  );
}

export default App;