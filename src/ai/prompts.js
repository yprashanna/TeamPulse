/**
 * All prompt templates live here — keeps the logic files clean
 * and makes it easy to iterate on prompts without touching business logic
 */

const TEAMPULSE_PERSONA = `You are TeamPulse, a friendly and professional AI assistant for Slack workspaces. 
You help teams communicate better, recognize great work, and stay organized.
Be concise, warm, and practical. Format responses for Slack (plain text or simple markdown).
Never use HTML. Keep responses under 400 words unless asked for detail.`;

const prompts = {
  /**
   * Generate the workload summary for /workload command
   */
  workloadSummary(userName, activityData) {
    const activityStr =
      activityData.length === 0
        ? 'No activity data available for this period.'
        : activityData
            .map(a => `Channel: ${a.channel_id}, Messages sent: ${a.messages}, Reactions received: ${a.reactions}`)
            .join('\n');

    return {
      system: TEAMPULSE_PERSONA,
      user: `Generate a friendly workload summary for ${userName} based on their Slack activity from the past 7 days.

Activity data:
${activityStr}

Write a 3-4 sentence summary that:
1. Highlights where they've been most active
2. Notes how busy their week looks
3. Gives one gentle suggestion (e.g., take breaks, great job staying engaged, etc.)

Be encouraging and avoid sounding like an HR report. Keep it human.`,
    };
  },

  /**
   * Answer a question using uploaded documents as context
   */
  answerFromDocs(question, documents) {
    const docsContext =
      documents.length === 0
        ? 'No documents have been uploaded yet.'
        : documents
            .map(d => `=== ${d.name} ===\n${d.content.slice(0, 2000)}`)
            .join('\n\n');

    return {
      system: `${TEAMPULSE_PERSONA}
You answer questions based ONLY on the provided company documents. 
If the answer isn't in the documents, say so clearly. Don't make things up.`,
      user: `Question: ${question}

Company Documents:
${docsContext}

Answer the question based only on the documents above. If you can't find relevant info, say "I couldn't find that in the uploaded documents."`,
    };
  },

  /**
   * Contextual response when someone @mentions the bot in a channel
   */
  channelMention(userMessage, channelContext) {
    return {
      system: `${TEAMPULSE_PERSONA}
You're being mentioned in a Slack channel. ${channelContext || ''}
Respond naturally and helpfully. If asked about features, mention: /tp-feedback, /recognize, /workload, /ask, /schedule-1on1.`,
      user: userMessage,
    };
  },

  /**
   * Format a recognition message for posting publicly
   */
  formatRecognition(fromName, toName, message) {
    return {
      system: TEAMPULSE_PERSONA,
      user: `${fromName} is recognizing ${toName} for: "${message}"

Write a short, enthusiastic 1-2 sentence public announcement for a Slack channel. 
Include some personality. Start with an emoji. Keep it under 100 words.`,
    };
  },

  /**
   * Suggest 1:1 meeting time slots
   */
  suggestMeetingTimes(requesterName, targetName) {
    const now = new Date();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return {
      system: TEAMPULSE_PERSONA,
      user: `${requesterName} wants to schedule a 1:1 with ${targetName}.
Today is ${dayNames[now.getDay()]}.

Suggest 3 specific meeting time options for the next 5 business days.
Format as a simple list with day, date, and time (e.g., "Monday Dec 18, 2:00 PM – 2:30 PM").
Keep it brief and actionable.`,
    };
  },
};

module.exports = prompts;
