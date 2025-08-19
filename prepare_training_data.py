import json
import os
import argparse
from datasets import Dataset

def format_for_training(entry):
    """Format a dataset entry for training."""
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

def prepare_dataset(input_file, output_file):
    """Prepare the dataset for training."""
    # Load the dataset
    with open(input_file, 'r') as f:
        data = json.load(f)
    
    # Format the data for training
    formatted_data = [format_for_training(entry) for entry in data]
    
    # Create a Hugging Face dataset
    dataset = Dataset.from_list(formatted_data)
    
    # Save the dataset
    dataset.save_to_disk(output_file)
    print(f"✅ Training dataset prepared and saved to: {output_file}")
    
    # Also save as JSON for reference
    with open(f"{output_file}.json", 'w') as f:
        json.dump(formatted_data, f, indent=2)
    print(f"✅ JSON reference file saved to: {output_file}.json")
    
    return dataset

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Prepare meeting dataset for training")
    parser.add_argument("--input", default="meeting_summarizer_dataset_500.json", help="Input dataset file")
    parser.add_argument("--output", default="training_dataset", help="Output directory for prepared dataset")
    args = parser.parse_args()
    
    prepare_dataset(args.input, args.output)