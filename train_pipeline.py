import os
import argparse
from dataset_generator import generate_meeting_dataset
from format_training_data import prepare_training_data
from finetune_model import finetune_model

def run_training_pipeline(num_entries=500, model_id="mistralai/Mistral-7B-Instruct-v0.2", api_key=None):
    """
    Run the complete training pipeline from data generation to model fine-tuning.
    
    Args:
        num_entries: Number of dataset entries to generate
        model_id: ID of the base model to fine-tune
        api_key: Hugging Face API key
        
    Returns:
        The fine-tuned model ID
    """
    print("=" * 50)
    print("MEETING SUMMARIZER TRAINING PIPELINE")
    print("=" * 50)
    
    # Step 1: Generate dataset
    print("\n📊 STEP 1: Generating synthetic meeting dataset...")
    dataset_file = "meeting_summarizer_dataset.json"
    generate_meeting_dataset(num_entries, dataset_file)
    
    # Step 2: Format training data
    print("\n📝 STEP 2: Formatting data for training...")
    training_file = "training_data.json"
    prepare_training_data(dataset_file, training_file)
    
    # Step 3: Fine-tune model
    print("\n🧠 STEP 3: Fine-tuning the model...")
    if not api_key:
        api_key = os.environ.get("HF_API_KEY")
        if not api_key:
            api_key = input("Enter your Hugging Face API key: ")
    
    fine_tuned_model = finetune_model(training_file, model_id, api_key)
    
    if fine_tuned_model:
        print("\n✅ TRAINING PIPELINE COMPLETED SUCCESSFULLY!")
        print(f"Fine-tuned model ID: {fine_tuned_model}")
        
        # Update the model ID in the application
        update_app_model(fine_tuned_model)
        
        return fine_tuned_model
    else:
        print("\n❌ TRAINING PIPELINE FAILED")
        return None

def update_app_model(model_id):
    """
    Update the model ID in the application.
    
    Args:
        model_id: The new model ID to use
    """
    script_path = "script.js"
    
    with open(script_path, 'r') as f:
        content = f.read()
    
    # Update the model ID in the apiConfig
    import re
    new_content = re.sub(
        r'model: [\'"].*?[\'"]',
        f'model: \'{model_id}\'',
        content
    )
    
    with open(script_path, 'w') as f:
        f.write(new_content)
    
    print(f"✅ Application updated to use the fine-tuned model: {model_id}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the meeting summarizer training pipeline")
    parser.add_argument("--entries", type=int, default=500, 
                        help="Number of dataset entries to generate")
    parser.add_argument("--model", default="mistralai/Mistral-7B-Instruct-v0.2", 
                        help="Base model ID to fine-tune")
    parser.add_argument("--api_key", default=os.environ.get("HF_API_KEY"), 
                        help="Hugging Face API key")
    args = parser.parse_args()
    
    run_training_pipeline(args.entries, args.model, args.api_key)