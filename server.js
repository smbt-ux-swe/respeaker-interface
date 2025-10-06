// server.js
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
  // item might look like: { "Trial_1": {...}, "Trial_2": {...}, "Trial_5": {...}, ... }
  // We want the largest trial number
  const trialKeys = Object.keys(item).filter((key) => key.startsWith('Trial_'));
  if (trialKeys.length === 0) return null;

  // Convert "Trial_5" => 5, "Trial_10" => 10, then find max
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
    //    We assume the Partition Key is date, and Sort Key is Pi_id.
    //    We then want to get *all* Pi_id for that date.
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
    // This returns multiple items (one per Pi_id, presumably).

    // 2) For each item, find the highest Trial_X, parse the data
    let groupsData = [];
    for (let i = 0; i < respData.Items.length; i++) {
      const item = respData.Items[i];
      // Example item: { Date: {S: '2025-04-03'}, Pi_id: {S: '2'}, Trial_5: {...} }

      // Convert from DynamoDB shapes to JS objects
      const piId = item.Pi_id.S;
      const trialKeys = Object.keys(item).filter((k) => k.startsWith('Trial_'));

      // Identify the highest trial
      const highestTrial = getHighestTrialKey(item);
      if (!highestTrial) continue; // no trial data found

      // trialData is the value of the highest trial
      // which is typically stored under item[highestTrial].M
      const trialDataRaw = item[highestTrial].M;
      
      // We'll convert that raw Dynamo object to a more readable structure.
      // Each key is like "0-60", "15-75", etc., each containing subkeys like "Emotion", "Word_Count", ...
      let timeframes = {};
      for (const timeframe in trialDataRaw) {
        const timeframeData = trialDataRaw[timeframe].M;
        // Parse each field within that timeframe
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
        date: item.date ? item.date.S : null,   // or item.Date.S, depending on how your table is defined
        piId,
        trial: highestTrial,
        timeframes,
      });
    }

    // 3) Also fetch from Team_assignment table the data for each Session/Pi_id
    //    The example you gave uses "SessionID" as key. Suppose Pi_id is same as SessionID
    //    We'll get them individually or do a BatchGet if needed.
    //    For demonstration, let's assume we just fetch them all or by matching sessionID = piId.
    //    This is entirely up to your schema, but here's a possible approach.

    // For demonstration, let's fetch them one by one:
    let teamAssignments = [];
    for (let groupObj of groupsData) {
      const piId = groupObj.piId;
      // Suppose "SessionID" == "piId"
      const paramsTeam = {
        TableName: 'Team_assignment',
        Key: {
          // SessionID: { S: piId },
          SessionID: { S: "3" },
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