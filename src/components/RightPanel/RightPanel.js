import React, { useState, useMemo } from 'react';
import styles from './RightPanel.module.css';

export default function RightPanel({ data, onClose }) {
  // Early return before any Hook is called
  if (!data) return null;

  // Move all Hooks into an always-rendered inner component
  return <RightPanelInner data={data} onClose={onClose} />;
}

function RightPanelInner({ data, onClose }) {
  // Manage sort order state ('asc' or 'desc')
  const [sortOrder, setSortOrder] = useState('asc');

  // Destructure key fields from data
  const { type, content = {}, groupId } = data;

  // Memoize sorted timeframes for speakers only
  const sortedTimeframes = useMemo(() => {
    if (type !== 'speaker' || !content.timeframeDetails) return [];
    const entries = Object.entries(content.timeframeDetails);
    return entries.sort(([a], [b]) => {
      const aStart = parseInt(a.split('-')[0], 10);
      const bStart = parseInt(b.split('-')[0], 10);
      return sortOrder === 'asc' ? aStart - bStart : bStart - aStart;
    });
  }, [type, content, sortOrder]);

  // Calculate group statistics
  const groupStats = useMemo(() => {
    if (type !== 'group' || !content.timeframes) return null;

    const stats = {};
    const timeframeEntries = Object.entries(content.timeframes);
    
    // Sort timeframes chronologically
    const sortedEntries = timeframeEntries.sort(([a], [b]) => {
      const aStart = parseInt(a.split('-')[0], 10);
      const bStart = parseInt(b.split('-')[0], 10);
      return aStart - bStart;
    });

    sortedEntries.forEach(([timeframe, data]) => {
      // Calculate dominant emotion
      const emotionCounts = {};
      Object.values(data.emotion || {}).forEach(emotion => {
        if (emotion) {
          emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
        }
      });
      const dominantEmotion = Object.entries(emotionCounts)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || 'neutral';

      // Calculate average word count
      const wordCounts = Object.values(data.wordCount || {}).filter(count => count > 0);
      const avgWordCount = wordCounts.length > 0 
        ? Math.round(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length)
        : 0;

      // Calculate dominant topic
      const topicCounts = {};
      Object.values(data.topics || {}).forEach(topics => {
        topics.forEach(topic => {
          const cleanTopic = topic.replace(/\.$/, '').toLowerCase();
          if (cleanTopic && !cleanTopic.includes('temp')) {
            topicCounts[cleanTopic] = (topicCounts[cleanTopic] || 0) + 1;
          }
        });
      });
      const dominantTopic = Object.entries(topicCounts)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || 'none';

      // Calculate on-topic percentage
      const offTopicData = Object.values(data.offTopic || {});
      const onTopicCount = offTopicData.filter(status => status === 'On-Topic').length;
      const onTopicPercentage = offTopicData.length > 0
        ? Math.round((onTopicCount / offTopicData.length) * 100)
        : 0;

      stats[timeframe] = {
        dominantEmotion,
        avgWordCount,
        dominantTopic,
        onTopicPercentage,
        speakerCount: Object.keys(data.emotion || {}).length
      };
    });

    return stats;
  }, [type, content]);

  // Sort group statistics
  const sortedGroupStats = useMemo(() => {
    if (!groupStats) return [];
    const entries = Object.entries(groupStats);
    return entries.sort(([a], [b]) => {
      const aStart = parseInt(a.split('-')[0], 10);
      const bStart = parseInt(b.split('-')[0], 10);
      return sortOrder === 'asc' ? aStart - bStart : bStart - aStart;
    });
  }, [groupStats, sortOrder]);

  // Count total timeframes for groups
  const timeframeCount =
    type === 'group' && content.timeframes
      ? Object.keys(content.timeframes).length
      : 0;

  return (
    <div className={styles.rightPanel}>
      <div className={styles.panelHeader}>
        <div className={styles.headerTitle}>
          {type === 'speaker' && (
            <div>
              <div className={styles.groupInfo}>Group {groupId}</div>
              <div className={styles.speakerInfo}>{content.speakerID}</div>
              <div className={styles.doaInfo}>DOA: {content.doa}</div>
            </div>
          )}
          {type === 'group' && (
            <div>
              <div className={styles.groupInfo}>Group {groupId}</div>
              <div className={styles.timeframeInfo}>
                {timeframeCount} Timeframes
              </div>
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className={styles.closeButton}
          aria-label="Close panel"
        >
          ×
        </button>
      </div>

      {type === 'speaker' && (
        <div className={styles.panelContent}>
          {/* Sort controls */}
          <div className={styles.sortControls}>
            <label className={styles.sortLabel}>Sort by time:</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className={styles.sortSelect}
            >
              <option value="asc">Earliest → Latest</option>
              <option value="desc">Latest → Earliest</option>
            </select>
          </div>

          {/* Speaker timeframe table */}
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Range</th>
                <th>Emotion</th>
                <th>Topics</th>
                <th>Words</th>
                <th>On Topic</th>
              </tr>
            </thead>
            <tbody>
              {sortedTimeframes.map(([range, detail], i) => (
                <tr key={`${range}-${i}`}>
                  <td>{range}</td>
                  <td className={styles.emotionCell}>{detail.emotion}</td>
                  <td className={styles.topicCell}>{(detail.topics || []).join(', ')}</td>
                  <td>{detail.wordCount}</td>
                  <td className={styles.onTopic}>{String(detail.onTopic)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {type === 'group' && groupStats && (
        <div className={styles.panelContent}>
          {/* Sort controls */}
          <div className={styles.sortControls}>
            <label className={styles.sortLabel}>Sort by time:</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className={styles.sortSelect}
            >
              <option value="asc">Earliest → Latest</option>
              <option value="desc">Latest → Earliest</option>
            </select>
          </div>

          {/* Group statistics table */}
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Time Range</th>
                <th>Dominant Emotion</th>
                <th>Main Topic</th>
                <th>Avg Words</th>
                <th>On-Topic %</th>
              </tr>
            </thead>
            <tbody>
              {sortedGroupStats.map(([timeframe, stats], i) => (
                <tr key={`${timeframe}-${i}`}>
                  <td>{timeframe}</td>
                  <td className={styles.emotionCell}>
                    {stats.dominantEmotion}
                  </td>
                  <td className={styles.topicCell}>
                    {stats.dominantTopic}
                  </td>
                  <td>{stats.avgWordCount}</td>
                  <td>
                    <span className={styles.onTopic}>
                      {stats.onTopicPercentage}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary statistics */}
          {/* <div className={styles.summarySection}>
            <h4 className={styles.summaryTitle}>Group Summary</h4>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Total Timeframes:</span>
                <span className={styles.summaryValue}>{timeframeCount}</span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Overall On-Topic:</span>
                <span className={styles.summaryValue}>
                  {Math.round(
                    sortedGroupStats.reduce((acc, [, stats]) => acc + stats.onTopicPercentage, 0) / 
                    sortedGroupStats.length
                  )}%
                </span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Avg Words/Speaker:</span>
                <span className={styles.summaryValue}>
                  {Math.round(
                    sortedGroupStats.reduce((acc, [, stats]) => acc + stats.avgWordCount, 0) / 
                    sortedGroupStats.length
                  )}
                </span>
              </div>
            </div>
          </div> */}
        </div>
      )}
    </div>
  );
}