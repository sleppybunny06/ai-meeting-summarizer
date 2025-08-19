import json
import random
import os

def generate_meeting_dataset(num_entries=500, output_file="meeting_dataset.json"):
    """
    Generate a synthetic dataset of meeting transcripts with summaries, decisions, and action items.
    
    Args:
        num_entries: Number of dataset entries to generate
        output_file: Path to save the JSON dataset
        
    Returns:
        The generated dataset
    """
    participants = [
        "Alice", "Bob", "Charlie", "David", "Emma", "Frank", "Grace", "Helen", "Ian",
        "Jack", "Karen", "Leo", "Mona", "Nina", "Oscar", "Paul", "Quinn", "Rachel",
        "Sam", "Tina", "Uma", "Victor", "Wendy", "Xavier", "Yara", "Zane"
    ]
    
    topics = [
        "sales targets", "marketing campaign", "product launch", "budget approval",
        "QA bugs", "app testing", "client proposal", "server performance", "conference logistics",
        "sprint planning", "customer feedback", "team updates", "feature prioritization",
        "financial projections", "recruitment plan", "training session", "team-building event",
        "project roadmap", "stakeholder meeting", "social media strategy"
    ]
    
    dataset = []
    
    for i in range(num_entries):
        # Select random participants for this meeting
        num_participants = random.randint(4, 6)
        meeting_participants = random.sample(participants, num_participants)
        
        # Select a random topic
        topic = random.choice(topics)
        
        # Generate transcript
        transcript_lines = []
        
        # Generate dialogue lines for each participant
        for speaker in meeting_participants:
            line_count = random.randint(2, 4)
            for _ in range(line_count):
                action = random.choice([
                    f"Let's discuss {topic}.",
                    f"We need to take action on {topic}.",
                    f"I can handle part of it.",
                    f"Let's finalize the plan for {topic}.",
                    f"We should update the documentation.",
                    f"Who will be responsible for this?",
                    f"Any blockers on {topic}?",
                    f"Let's set a deadline for {topic}.",
                    f"We need to report progress on {topic}."
                ])
                transcript_lines.append(f"{speaker}: {action}")
        
        # Generate summary points
        summary = [
            f"Discussed {topic} in detail.",
            "Identified key actions and responsibilities.",
            "Agreed on next steps and deadlines."
        ]
        
        # Generate decisions
        decisions = [
            f"Proceed with the plan for {topic}.",
            f"Assign responsibilities for {topic} tasks.",
            f"Set deadlines and monitor progress for {topic}."
        ]
        
        # Generate action items
        action_items = []
        num_actions = min(random.randint(2, 5), len(meeting_participants))
        for participant in random.sample(meeting_participants, k=num_actions):
            task_action = f"Complete task related to {topic}"
            action_items.append({"task": task_action, "assigned_to": participant})
        
        # Add entry to dataset
        dataset.append({
            "transcript": "\n".join(transcript_lines),
            "summary": summary,
            "decisions": decisions,
            "action_items": action_items
        })
    
    # Save the dataset
    with open(output_file, "w") as f:
        json.dump(dataset, f, indent=2)
    
    print(f"✅ {num_entries}-entry high-quality meeting dataset generated: {output_file}")
    return dataset

if __name__ == "__main__":
    generate_meeting_dataset(500, "meeting_summarizer_dataset_500.json")