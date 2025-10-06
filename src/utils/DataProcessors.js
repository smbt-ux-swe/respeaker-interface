/**
 * Extracts unique topics from group data
 * @param {Array} groupsData - Array of group objects
 * @returns {Array} Array of unique topic strings
 */
export function extractTopicsFromData(groupsData) {
    const topicSet = new Set();
  
    groupsData.forEach((group) => {
      Object.values(group.timeframes).forEach((timeframe) => {
        Object.values(timeframe.topics || {}).forEach((topicArray) => {
          topicArray.forEach((topic) => {
            const cleanedTopic = cleanTopicString(topic);
            if (cleanedTopic) {
              topicSet.add(cleanedTopic);
            }
          });
        });
      });
    });
  
    return Array.from(topicSet);
  }
  
  /**
   * Cleans a topic string by removing trailing punctuation and normalizing case
   * @param {string} topic - Raw topic string
   * @returns {string} Cleaned topic string
   */
  export function cleanTopicString(topic) {
    if (topic.includes('temp')) return '';
    return topic.replace(/\.$/, '').toLowerCase().trim();
  }
  
  /**
   * Merges group data with team speaker assignments
   * @param {Array} groupsData - Array of group objects
   * @param {Array} teamAssignments - Array of team assignment objects
   * @returns {Array} Merged group data with speakers
   */
  export function mergeGroupsWithSpeakers(groupsData, teamAssignments) {
    return groupsData.map((group) => {
      const matchingTeam = teamAssignments.find(
        team => team.sessionId === group.piId
      );
  
      return {
        ...group,
        speakers: matchingTeam
          ? matchingTeam.speakers.filter(speaker => !speaker.id.includes('temp'))
          : []
      };
    });
  }