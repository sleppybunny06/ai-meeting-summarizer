// Serverless function to proxy requests to Hugging Face API
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { transcript } = req.body;
    
    if (!transcript) {
      return res.status(400).json({ error: 'Transcript is required' });
    }

    // Prepare the prompt for the AI
    const prompt = `
You are an AI Meeting Summarizer. Your job is to read transcripts of meetings and generate structured, clear, and professional summaries.

Instructions:
- Always output in structured sections
- Be concise but precise
- Do not repeat small talk, greetings, or irrelevant details
- Use bullet points, not long paragraphs
- Format output in Markdown for readability
- If the transcript is messy (interruptions, incomplete sentences), infer meaning intelligently but never invent facts not in the transcript

Required Output Format:
1. Meeting Summary → 4–6 bullet points of main discussion themes
2. Key Decisions → List all final decisions reached
3. Action Items → Tasks with responsible person + deadline (if mentioned). If no assignee is mentioned, mark as "Unassigned"
4. Open Questions → Issues not resolved in the meeting

Here is the meeting transcript to summarize:

${transcript}

Please provide a structured summary following the format described above.
`;

    // Get API key from environment variable
    const apiKey = process.env.HUGGING_FACE_API_KEY;
    const model = 'mistralai/Mistral-7B-Instruct-v0.2';
    
    // Call the Hugging Face Inference API
    const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 1024,
          temperature: 0.7,
          top_p: 0.95,
          do_sample: true
        }
      })
    });

    if (!response.ok) {
      if (response.status === 401) {
        return res.status(401).json({ error: 'API key error. Please contact the administrator.' });
      } else if (response.status === 503) {
        return res.status(503).json({ error: 'The model is currently loading. Please try again in a few moments.' });
      } else {
        const errorData = await response.json();
        return res.status(response.status).json({ error: errorData.error || 'Failed to generate summary' });
      }
    }

    const data = await response.json();
    
    // Extract the generated text from the response
    let summaryText = '';
    
    if (Array.isArray(data) && data.length > 0) {
      summaryText = data[0].generated_text || '';
      
      // Remove the prompt from the response if it's included
      if (summaryText.includes(prompt)) {
        summaryText = summaryText.substring(prompt.length).trim();
      }
    } else if (data.generated_text) {
      summaryText = data.generated_text;
      
      // Remove the prompt from the response if it's included
      if (summaryText.includes(prompt)) {
        summaryText = summaryText.substring(prompt.length).trim();
      }
    } else {
      return res.status(500).json({ error: 'Unexpected response format from API' });
    }
    
    return res.status(200).json({ summary: summaryText });
  } catch (error) {
    console.error('Error in summarize API:', error);
    return res.status(500).json({ error: 'Failed to generate summary: ' + error.message });
  }
}