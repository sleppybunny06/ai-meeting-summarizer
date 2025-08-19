import os
import json
import argparse
import requests
from tqdm import tqdm
import time

def upload_training_file(file_path, api_key):
    """
    Upload a training file to the Hugging Face API.
    
    Args:
        file_path: Path to the training data file
        api_key: Hugging Face API key
        
    Returns:
        The response from the API
    """
    headers = {
        "Authorization": f"Bearer {api_key}"
    }
    
    with open(file_path, 'rb') as f:
        response = requests.post(
            "https://api-inference.huggingface.co/api/v1/files",
            headers=headers,
            files={"file": f}
        )
    
    if response.status_code == 200:
        print(f"✅ Training file uploaded successfully: {response.json()['id']}")
        return response.json()
    else:
        print(f"❌ Error uploading training file: {response.text}")
        return None

def create_finetune_job(file_id, model_id, api_key):
    """
    Create a fine-tuning job on the Hugging Face API.
    
    Args:
        file_id: ID of the uploaded training file
        model_id: ID of the base model to fine-tune
        api_key: Hugging Face API key
        
    Returns:
        The response from the API
    """
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    data = {
        "training_file": file_id,
        "model": model_id,
        "suffix": "meeting-summarizer"
    }
    
    response = requests.post(
        "https://api-inference.huggingface.co/api/v1/fine-tunes",
        headers=headers,
        json=data
    )
    
    if response.status_code == 200:
        print(f"✅ Fine-tuning job created successfully: {response.json()['id']}")
        return response.json()
    else:
        print(f"❌ Error creating fine-tuning job: {response.text}")
        return None

def check_finetune_status(job_id, api_key):
    """
    Check the status of a fine-tuning job.
    
    Args:
        job_id: ID of the fine-tuning job
        api_key: Hugging Face API key
        
    Returns:
        The response from the API
    """
    headers = {
        "Authorization": f"Bearer {api_key}"
    }
    
    response = requests.get(
        f"https://api-inference.huggingface.co/api/v1/fine-tunes/{job_id}",
        headers=headers
    )
    
    if response.status_code == 200:
        return response.json()
    else:
        print(f"❌ Error checking fine-tuning status: {response.text}")
        return None

def finetune_model(training_file, model_id, api_key):
    """
    Fine-tune a model using the Hugging Face API.
    
    Args:
        training_file: Path to the training data file
        model_id: ID of the base model to fine-tune
        api_key: Hugging Face API key
        
    Returns:
        The fine-tuned model ID
    """
    # Upload training file
    file_response = upload_training_file(training_file, api_key)
    if not file_response:
        return None
    
    # Create fine-tuning job
    job_response = create_finetune_job(file_response['id'], model_id, api_key)
    if not job_response:
        return None
    
    job_id = job_response['id']
    
    # Monitor fine-tuning progress
    print("Monitoring fine-tuning progress...")
    with tqdm(total=100) as pbar:
        last_progress = 0
        while True:
            status = check_finetune_status(job_id, api_key)
            if not status:
                time.sleep(60)
                continue
            
            if status['status'] == 'succeeded':
                print(f"✅ Fine-tuning completed successfully!")
                print(f"Fine-tuned model ID: {status['fine_tuned_model']}")
                return status['fine_tuned_model']
            
            if status['status'] == 'failed':
                print(f"❌ Fine-tuning failed: {status.get('error', 'Unknown error')}")
                return None
            
            # Update progress bar
            if 'progress' in status:
                current_progress = int(status['progress'] * 100)
                pbar.update(current_progress - last_progress)
                last_progress = current_progress
            
            time.sleep(60)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fine-tune a model for meeting summarization")
    parser.add_argument("--training_file", default="training_data.json", 
                        help="Path to the training data file")
    parser.add_argument("--model", default="mistralai/Mistral-7B-Instruct-v0.2", 
                        help="Base model ID to fine-tune")
    parser.add_argument("--api_key", default=os.environ.get("HF_API_KEY"), 
                        help="Hugging Face API key")
    args = parser.parse_args()
    
    if not args.api_key:
        args.api_key = input("Enter your Hugging Face API key: ")
    
    finetune_model(args.training_file, args.model, args.api_key)