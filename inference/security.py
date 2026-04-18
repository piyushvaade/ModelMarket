import os
from dotenv import load_dotenv
from eth_account import Account
from eth_account.messages import encode_defunct
from eth_utils import keccak

load_dotenv()

# The Oracle address that matches the contract's oracleNode
ORACLE_ADDRESS = os.getenv("ORACLE_ADDRESS", "0x6828c1D9E58A07e981fA76d26648102703E5d0F0")
ORACLE_PRIVATE_KEY = os.getenv("ORACLE_PRIVATE_KEY")

def generate_ethereum_signature(request_id: str) -> str:
    """
    Generates an Ethereum ECDSA signature for a requestId.
    The contract expects: keccak256(abi.encodePacked(uint256(requestId)))
    """
    if not ORACLE_PRIVATE_KEY:
        print("ERROR: ORACLE_PRIVATE_KEY not found in environment")
        return ""

    try:
        # 1. Extract digits and convert requestId to 32-byte big-endian integer (uint256)
        import re
        numeric_id = re.sub(r'\D', '', str(request_id))
        if not numeric_id:
            return ""
            
        req_id_int = int(numeric_id)
        req_id_bytes = req_id_int.to_bytes(32, byteorder='big')
        
        # 2. Hash it (keccak256)
        message_hash = keccak(req_id_bytes)
        
        # 3. Create the Ethereum Signed Message (\x19Ethereum Signed Message:\n32...)
        signable_message = encode_defunct(primitive=message_hash)
        
        # 4. Sign with the private key
        signed_message = Account.sign_message(signable_message, private_key=ORACLE_PRIVATE_KEY)
        
        return signed_message.signature.hex()
    except Exception as e:
        print(f"Error generating signature: {e}")
        return ""

def generate_output_hash(output: str) -> str:
    """Generates a SHA-256 hash of the output string for verification."""
    import hashlib
    return hashlib.sha256(output.encode()).hexdigest()
