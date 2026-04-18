import torch
import torch.nn as nn
import re

# --- PyTorch Model Definition ---

class TinySentimentModel(nn.Module):
    def __init__(self, vocab_size):
        super(TinySentimentModel, self).__init__()
        # 8-dimensional embeddings for a tiny vocab
        self.embedding = nn.EmbeddingBag(vocab_size, 8, sparse=False)
        self.fc = nn.Linear(8, 2) # 2 classes: Positive, Negative

    def forward(self, text_indices, offsets):
        embedded = self.embedding(text_indices, offsets)
        return self.fc(embedded)

# --- Initialization ---

# Small vocabulary for hackathon MVP
VOCAB = {
    "<pad>": 0, "good": 1, "amazing": 2, "great": 3, "excellent": 4, "happy": 5,
    "bad": 6, "terrible": 7, "worst": 8, "sad": 9, "unhappy": 10
}
VOCAB_SIZE = len(VOCAB)

# Create model and set to evaluation mode
model = TinySentimentModel(VOCAB_SIZE)
model.eval()

# Manually set deterministic weights for the MVP demonstration
# Positive words (indices 1-5) will influence class 0 (Positive)
# Negative words (indices 6-10) will influence class 1 (Negative)
with torch.no_grad():
    # Weight initialization: Positive words boost class 0, Negative boost class 1
    # We use a simple 1.0 or -1.0 bias in the embedding weights for demonstration
    for i in range(1, 6):
        model.embedding.weight[i] = torch.tensor([1.0] * 8)
    for i in range(6, 11):
        model.embedding.weight[i] = torch.tensor([-1.0] * 8)
    
    # Linear layer: Class 0 (Positive) responds to positive sums
    model.fc.weight[0] = torch.tensor([1.0] * 8)
    model.fc.weight[1] = torch.tensor([-1.0] * 8)
    model.fc.bias.fill_(0.0)

# --- Inference Functions ---

def preprocess_text(text: str):
    """Tokenizes and converts text to tensor indices."""
    tokens = re.findall(r'\w+', text.lower())
    indices = [VOCAB[t] for t in tokens if t in VOCAB]
    if not indices:
        indices = [0] # Padding if no vocab words found
    
    indices_tensor = torch.tensor(indices, dtype=torch.long)
    offsets = torch.tensor([0], dtype=torch.long)
    return indices_tensor, offsets

def sentiment_pytorch_inference(text: str) -> str:
    """Runs inference using the PyTorch model."""
    indices, offsets = preprocess_text(text)
    
    with torch.no_grad():
        output = model(indices, offsets)
        prediction = output.argmax(1).item()
    
    return "positive" if prediction == 0 else "negative"

def text_summarizer_mock(text: str) -> str:
    """Mock summarizer: returns first 50 characters."""
    return text[:50] + "..." if len(text) > 50 else text

def language_detector_mock(text: str) -> str:
    """Mock language detector based on common words."""
    if any(word in text.lower() for word in ["the", "is", "and"]):
        return "english"
    elif any(word in text.lower() for word in ["le", "la", "et"]):
        return "french"
    return "unknown"

# Model Mapping
MODEL_REGISTRY = {
    "sentiment-v1": sentiment_pytorch_inference,
    "summarizer-v1": text_summarizer_mock,
    "lang-detector-v1": language_detector_mock
}

def execute_model(model_id: str, input_data: str) -> str:
    """Retrieves and executes a model based on ID."""
    model_func = MODEL_REGISTRY.get(model_id)
    if not model_func:
        return f"Error: Model '{model_id}' not found."
    
    return model_func(input_data)
