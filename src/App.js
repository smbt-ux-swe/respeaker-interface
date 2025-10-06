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
  const [pinnedData, setPinnedData] = useState(null);

  const handleSpeakerClick = (speaker, groupId) => {
    setPinnedData({ type: 'speaker', content: speaker, groupId });
  };

  const handleGroupClick = (group) => {
    setPinnedData({ type: 'group', content: group, groupId: group.piId });
  };

  const handleClosePanel = () => {
    setPinnedData(null);
  };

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
                onSpeakerClick={(speaker) => handleSpeakerClick(speaker, group.piId)}
                onGroupClick={handleGroupClick}
                selectedData={pinnedData}
              />
            ))}
          </div>
        </div>

        {pinnedData && (
          <RightPanel 
            data={pinnedData}
            onClose={handleClosePanel}
          />
        )}
      </div>
    </div>
  );
}

export default App;