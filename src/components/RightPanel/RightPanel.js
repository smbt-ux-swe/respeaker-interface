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
                <th>On Topic</th>
                <th>Topics</th>
                <th>Words</th>
              </tr>
            </thead>
            <tbody>
              {sortedTimeframes.map(([range, detail], i) => (
                <tr key={`${range}-${i}`}>
                  <td>{range}</td>
                  <td>{detail.emotion}</td>
                  <td>{String(detail.onTopic)}</td>
                  <td>{(detail.topics || []).join(', ')}</td>
                  <td>{detail.wordCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {type === 'group' && (
        <div className={styles.panelContent}>
          {/* Group summary info */}
          <p className={styles.groupDescription}>
            This group has {timeframeCount} timeframes of data.
            <br />
            <br />
            Click on individual speakers to see detailed information.
          </p>
        </div>
      )}
    </div>
  );
}
