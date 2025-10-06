const DEFAULT_COLOR = '#d9d9d9';
const DEFAULT_EMOTION = 'neutral';

/**
 * Processes speaker data to calculate aggregated statistics
 * @param {Array} speakers - Array of speaker objects
 * @param {Object} timeframes - Timeframe data object
 * @param {Array} timeframeKeys - Sorted timeframe keys
 * @param {Object} topicColors - Topic to color mapping
 * @returns {Array} Processed speaker data with statistics
 */
export function processSpeakerData(speakers, timeframes, timeframeKeys, topicColors) {
  return speakers.map((speaker) => {
    const {
      totalWordCount,
      topicFrequency,
      timeframeDetails
    } = aggregateSpeakerStats(speaker, timeframes, timeframeKeys);

    const latestEmotion = getLatestEmotion(timeframes, timeframeKeys, speaker.id);
    const modeTopic = findModeTopic(topicFrequency);
    const color = getTopicColor(modeTopic, topicColors);

    return {
      ...speaker,
      totalWordCount,
      latestEmotion,
      color,
      timeframeDetails
    };
  });
}

/**
 * Aggregates statistics for a single speaker across all timeframes
 * @param {Object} speaker - Speaker object
 * @param {Object} timeframes - Timeframe data
 * @param {Array} timeframeKeys - Sorted timeframe keys
 * @returns {Object} Aggregated statistics
 */
function aggregateSpeakerStats(speaker, timeframes, timeframeKeys) {
  let totalWordCount = 0;
  const topicFrequency = {};
  const timeframeDetails = {};

  timeframeKeys.forEach((key) => {
    const timeframe = timeframes[key];
    const emotion = timeframe.emotion[speaker.id];
    const wordCount = timeframe.wordCount[speaker.id] || 0;
    const topics = timeframe.topics[speaker.id] || [];
    const isOnTopic = timeframe.offTopic[speaker.id] === 'On-Topic';

    totalWordCount += wordCount;

    // Count topic occurrences
    topics.forEach((topic) => {
      const cleanTopic = topic.replace(/\.$/, '').toLowerCase();
      topicFrequency[cleanTopic] = (topicFrequency[cleanTopic] || 0) + 1;
    });

    timeframeDetails[key] = {
      emotion: emotion || 'N/A',
      onTopic: isOnTopic ? 'Yes' : 'No',
      topics: topics.map(topic => topic.replace(/\.$/, '')),
      wordCount
    };
  });

  return { totalWordCount, topicFrequency, timeframeDetails };
}

/**
 * Gets the latest emotion for a speaker
 * @param {Object} timeframes - Timeframe data
 * @param {Array} timeframeKeys - Sorted timeframe keys
 * @param {string} speakerId - Speaker ID
 * @returns {string} Latest emotion
 */
function getLatestEmotion(timeframes, timeframeKeys, speakerId) {
  const latestKey = timeframeKeys[timeframeKeys.length - 1];
  return timeframes[latestKey].emotion[speakerId] || DEFAULT_EMOTION;
}

/**
 * Finds the most frequent topic (mode)
 * @param {Object} topicFrequency - Topic frequency map
 * @returns {string|null} Most frequent topic or null
 */
function findModeTopic(topicFrequency) {
  let modeTopic = null;
  let maxCount = 0;

  Object.entries(topicFrequency).forEach(([topic, count]) => {
    if (count > maxCount) {
      maxCount = count;
      modeTopic = topic;
    }
  });

  return modeTopic;
}

/**
 * Gets the color for a topic
 * @param {string|null} topic - Topic string
 * @param {Object} topicColors - Topic to color mapping
 * @returns {string} Color hex code
 */
function getTopicColor(topic, topicColors) {
  return topic && topicColors[topic] ? topicColors[topic] : DEFAULT_COLOR;
}