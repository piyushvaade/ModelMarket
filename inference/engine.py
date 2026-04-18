import os
import logging
from mistralai.client import Mistral
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# --- Configuration ---
MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")

# Initialize Mistral client
client = None
if MISTRAL_API_KEY:
    client = Mistral(api_key=MISTRAL_API_KEY)
else:
    logging.error("MISTRAL_API_KEY not found in environment variables.")

# --- Model Functions ---

def financial_analyst_v1(text: str) -> str:
    """Acts as a senior financial analyst and returns a structured analysis."""
    if not client:
        return "Error: Mistral client not initialized. Please check API key."
    
    try:
        response = client.chat.complete(
            model="mistral-small-latest",
            messages=[
                {
                    "role": "system", 
                    "content": "You are a senior financial analyst. Provide a structured analysis covering: key metrics, risks, opportunities, and a one-line verdict."
                },
                {"role": "user", "content": text}
            ]
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"Error during financial analysis: {str(e)}"

def code_reviewer_v1(text: str) -> str:
    """Acts as a senior software engineer and returns a structured code review."""
    if not client:
        return "Error: Mistral client not initialized. Please check API key."
    
    try:
        response = client.chat.complete(
            model="mistral-small-latest",
            messages=[
                {
                    "role": "system", 
                    "content": "You are a senior software engineer. Review the provided code for: bugs, security issues, and suggested improvements. Provide an overall quality score out of 10."
                },
                {"role": "user", "content": text}
            ]
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"Error during code review: {str(e)}"

def research_summarizer_v1(text: str) -> str:
    """Acts as a research analyst and returns a structured research summary."""
    if not client:
        return "Error: Mistral client not initialized. Please check API key."
    
    try:
        response = client.chat.complete(
            model="mistral-small-latest",
            messages=[
                {
                    "role": "system", 
                    "content": "You are a research analyst. Summarize the research text covering: main finding, methodology, key results, and practical implications."
                },
                {"role": "user", "content": text}
            ]
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"Error during research summarization: {str(e)}"

# --- Model Mapping ---

MODEL_REGISTRY = {
    "financial-analyst-v1": financial_analyst_v1,
    "code-reviewer-v1": code_reviewer_v1,
    "research-summarizer-v1": research_summarizer_v1,
    "1": financial_analyst_v1, # Alias for Marketplace
    "2": code_reviewer_v1,     # Alias for Marketplace
    "3": research_summarizer_v1 # Alias for Marketplace
}

def execute_model(model_id: str, input_data: str) -> str:
    """Retrieves and executes a model based on ID."""
    model_func = MODEL_REGISTRY.get(model_id)
    if not model_func:
        return f"Error: Model '{model_id}' not found."
    
    return model_func(input_data)
