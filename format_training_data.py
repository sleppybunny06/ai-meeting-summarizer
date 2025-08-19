import json
import os
import argparse

def format_for_training(entry):
    """
    Format a dataset entry for training with the Hugging Face API.
    
    Args:
        entry: A dictionary containing transcript, summary, decisions, and action_items
        
    Returns:
        A dictionary with prompt and completion fields
    """
    transcript = entry["transcript"]
    
    # Format the summary in markdown
    summary_points = "\n".join([f"- {point}" for point in entry["summary"]])
    decisions = "\n".join([f"- {decision}" for decision in entry["decisions"]])
    
    # Format action items
    action_items = []
    for item in entry["action_items"]:
        action_items.append(f"- [{item['assigned_to']}] {item['task']}")
    action_items_text = "\n".join(action_items)
    
    # Create the formatted output
    output = f"""### Meeting Summary

{summary_points}

### Key Decisions

{decisions}

### Action Items

{action_items_text}

### Open Questions

- No open questions identified in the transcript.
"""
    
    # Create the prompt
    prompt = f"""You are an AI Meeting Summarizer. Your job is to read transcripts of meetings and generate structured, clear, and professional summaries.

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

{transcript}

Please provide a structured summary following the format described above.
"""
    
    return {
        "prompt": prompt,
        "completion": output
    }

def prepare_training_data(input_file, output_file):
    """
    Prepare the dataset for training with the Hugging Face API.
    
    Args:
        input_file: Path to the input JSON dataset
        output_file: Path to save the formatted training data
        
    Returns:
        The formatted training data
    """
    # Load the dataset
    with open(input_file, 'r') as f:
        data = json.load(f)
    
    # Format the data for training
    formatted_data = [format_for_training(entry) for entry in data]
    
    # Save the formatted data
    with open(output_file, 'w') as f:
        json.dump(formatted_data, f, indent=2)
    
    print(f"✅ Training data formatted and saved to: {output_file}")
    return formatted_data

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Format meeting dataset for training")
    parser.add_argument("--input", default="meeting_summarizer_dataset_500.json", 
                        help="Input dataset file")
    parser.add_argument("--output", default="training_data.json", 
                        help="Output file for formatted training data")
    args = parser.parse_args()
    
    prepare_training_data(args.input, args.output)