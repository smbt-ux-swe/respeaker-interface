import { useState, useEffect } from 'react';
import axios from 'axios';
import { generateTopicColors } from '../utils/generateTopicColors';
import { extractTopicsFromData, mergeGroupsWithSpeakers } from '../utils/DataProcessors';

/**
 * Custom hook to fetch and process group data from the API
 * @param {Object} config - API configuration object
 * @returns {Object} { data, topicColors, isLoading }
 */
export default function UseGroupData(config) {
  const [rawData, setRawData] = useState(null);
  const [topicColors, setTopicColors] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  // Fetch data from API
  useEffect(() => {
    let intervalId;

    async function fetchData() {
      try {
        const url = `${config.BASE_URL}?date=${config.DEFAULT_DATE}`;
        const response = await axios.get(url);
        setRawData(response.data);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setIsLoading(false);
      }
    }

    fetchData();
    intervalId = setInterval(fetchData, config.POLL_INTERVAL);

    return () => clearInterval(intervalId);
  }, [config.BASE_URL, config.DEFAULT_DATE, config.POLL_INTERVAL]);

  // Generate topic colors when data changes
  useEffect(() => {
    if (!rawData) return;

    const topics = extractTopicsFromData(rawData.groupsData);
    setTopicColors(generateTopicColors(topics));
  }, [rawData]);

  // Merge groups with speaker assignments
  const processedData = rawData 
    ? mergeGroupsWithSpeakers(rawData.groupsData, rawData.teamAssignments)
    : [];

  return {
    data: processedData,
    topicColors,
    isLoading
  };
}