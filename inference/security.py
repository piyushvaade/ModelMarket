import hashlib
import os
from dotenv import load_dotenv

load_dotenv()

# Load secret key from environment or fallback to default for MVP
SECRET_KEY = os.getenv("SIGNATURE_SECRET", "default_secret_key_change_me")

def generate_output_hash(output: str) -> str:
    """Generates a SHA-256 hash of the output string."""
    return hashlib.sha256(output.encode()).hexdigest()

def generate_signature(output: str) -> str:
    """Generates a deterministic signature: hash(output + secret_key)."""
    payload = output + SECRET_KEY
    return hashlib.sha256(payload.encode()).hexdigest()
