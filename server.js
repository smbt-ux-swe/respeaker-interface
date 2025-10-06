// server.js - Updated with available dates endpoint
require('dotenv').config(); 
const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configure AWS credentials & region (adjust for your environment)
AWS.config.update({
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

const dynamoDB = new AWS.DynamoDB();

// -----------------------------------------------------------------------------
// Helper: Find the highest "Trial_x" in the data object
// -----------------------------------------------------------------------------
function getHighestTrialKey(item) {
  const trialKeys = Object.keys(item).filter((key) => key.startsWith('Trial_'));
  if (trialKeys.length === 0) return null;

  let maxNum = 0;
  let maxTrial = null;
  trialKeys.forEach((t) => {
    const number = parseInt(t.replace('Trial_', ''), 10);
    if (number > maxNum) {
      maxNum = number;
      maxTrial = t;
    }
  });
  return maxTrial;
}

// -----------------------------------------------------------------------------
// Route: GET /api/available-dates
// Returns all unique dates that have data in the respeaker-analysis table
// -----------------------------------------------------------------------------
app.get('/api/available-dates', async (req, res) => {
  try {
    // Scan the table to get all unique dates
    // Note: In production, you might want to maintain a separate index or table for this
    const params = {
      TableName: 'respeaker-analysis',
      ProjectionExpression: '#Date',
      ExpressionAttributeNames: {
        '#Date': 'Date'
      }
    };

    const data = await dynamoDB.scan(params).promise();
    
    // Extract unique dates
    const dates = [...new Set(data.Items.map(item => item.Date.S))];
    dates.sort((a, b) => new Date(b) - new Date(a)); // Sort by most recent first

    return res.status(200).json({ dates });
  } catch (error) {
    console.error('Error fetching available dates:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// -----------------------------------------------------------------------------
// Route: GET /api/data
// Fetches the latest trial data from respeaker-analysis for a given date
// and the team assignment from Team_assignment for the same session ID (or Pi_id).
// Query params example: ?date=2025-04-03
// -----------------------------------------------------------------------------
app.get('/api/data', async (req, res) => {
  try {
    const dateParam = req.query.date; 
    if (!dateParam) {
      return res.status(400).json({ error: 'Missing "date" query parameter' });
    }

    // 1) Fetch from respeaker-analysis table all items matching date = dateParam
    const paramsRespeaker = {
      TableName: 'respeaker-analysis',
      KeyConditionExpression: '#Date = :dateVal',
      ExpressionAttributeNames: {
        '#Date': 'Date',
      },
      ExpressionAttributeValues: {
        ':dateVal': { S: dateParam },
      },
    };

    const respData = await dynamoDB.query(paramsRespeaker).promise();

    // 2) For each item, find the highest Trial_X, parse the data
    let groupsData = [];
    for (let i = 0; i < respData.Items.length; i++) {
      const item = respData.Items[i];
      const piId = item.Pi_id.S;
      
      // Identify the highest trial
      const highestTrial = getHighestTrialKey(item);
      if (!highestTrial) continue;

      const trialDataRaw = item[highestTrial].M;
      
      // Convert that raw Dynamo object to a more readable structure
      let timeframes = {};
      for (const timeframe in trialDataRaw) {
        const timeframeData = trialDataRaw[timeframe].M;
        let parsedEmotion = {};
        let parsedWordCount = {};
        let parsedTopics = {};
        let parsedFirstWords = {};
        let parsedOffTopic = {};
        let parsedCheckNotSpoken = {};

        if (timeframeData.Emotion && timeframeData.Emotion.S) {
          try {
            parsedEmotion = JSON.parse(timeframeData.Emotion.S);
          } catch (e) {
            console.warn('Invalid JSON in Emotion:', timeframeData.Emotion.S);
          }
        }
        if (timeframeData.Word_Count && timeframeData.Word_Count.S) {
          try {
            parsedWordCount = JSON.parse(timeframeData.Word_Count.S);
          } catch (e) {
            console.warn('Invalid JSON in Word_Count:', timeframeData.Word_Count.S);
          }
        }
        if (timeframeData.Topics && timeframeData.Topics.S) {
          try {
            parsedTopics = JSON.parse(timeframeData.Topics.S);
          } catch (e) {
            console.warn('Invalid JSON in Topics:', timeframeData.Topics.S);
          }
        }
        if (timeframeData.First_Words_Spoken && timeframeData.First_Words_Spoken.S) {
          try {
            parsedFirstWords = JSON.parse(timeframeData.First_Words_Spoken.S);
          } catch (e) {
            console.warn('Invalid JSON in First_Words_Spoken:', timeframeData.First_Words_Spoken.S);
          }
        }
        if (timeframeData.Off_Topic && timeframeData.Off_Topic.S) {
          try {
            parsedOffTopic = JSON.parse(timeframeData.Off_Topic.S);
          } catch (e) {
            console.warn('Invalid JSON in Off_Topic:', timeframeData.Off_Topic.S);
          }
        }
        if (timeframeData.Check_Speakers_Not_Spoken && timeframeData.Check_Speakers_Not_Spoken.S) {
          try {
            parsedCheckNotSpoken = JSON.parse(timeframeData.Check_Speakers_Not_Spoken.S);
          } catch (e) {
            console.warn('Invalid JSON in Check_Speakers_Not_Spoken:', timeframeData.Check_Speakers_Not_Spoken.S);
          }
        }

        timeframes[timeframe] = {
          emotion: parsedEmotion,
          wordCount: parsedWordCount,
          topics: parsedTopics,
          firstWords: parsedFirstWords,
          offTopic: parsedOffTopic,
          notSpoken: parsedCheckNotSpoken,
        };
      }

      groupsData.push({
        date: dateParam,
        piId,
        trial: highestTrial,
        timeframes,
      });
    }

    // 3) Fetch from Team_assignment table for each Session/Pi_id
    let teamAssignments = [];
    for (let groupObj of groupsData) {
      const piId = groupObj.piId;
      // For now using hardcoded SessionID: "3" as in original
      // You may want to change this to use piId or another mapping
      const paramsTeam = {
        TableName: 'Team_assignment',
        Key: {
          SessionID: { S: "3" }, // Or use piId if that's the correct mapping
        },
      };
      try {
        const teamData = await dynamoDB.getItem(paramsTeam).promise();
        if (teamData && teamData.Item) {
          teamAssignments.push({
            sessionId: piId,
            speakers: teamData.Item.Speakers
              ? teamData.Item.Speakers.L.map((s) => {
                  return {
                    doa: s.M.DOA.N,
                    id: s.M.ID.S,
                    speakerID: s.M.SpeakerID.S,
                  };
                })
              : [],
          });
        }
      } catch (err) {
        console.error('Error fetching team data for Pi_id:', piId, err);
      }
    }

    // Combine the data
    const response = {
      groupsData,
      teamAssignments,
    };
    return res.status(200).json(response);
  } catch (error) {
    console.error('Error in /api/data', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Start server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});