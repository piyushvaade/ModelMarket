import os
from dotenv import load_dotenv
from eth_account import Account
from eth_account.messages import encode_defunct
from eth_utils import keccak

# Need to load the env to get ORACLE_PRIVATE_KEY
load_dotenv()
from security import generate_ethereum_signature, ORACLE_ADDRESS, ORACLE_PRIVATE_KEY

print(f"Oracle Address from .env: {ORACLE_ADDRESS}")
print(f"Oracle Private Key loaded: {'YES' if ORACLE_PRIVATE_KEY else 'NO'}")

# Generate a signature for requestId 123
request_id = "123"
signature_hex = generate_ethereum_signature(request_id)
print(f"Generated Signature: {signature_hex}")

if not signature_hex:
    print("FAILED: Signature is empty")
    exit(1)

# Now recover it
req_id_int = int(request_id)
req_id_bytes = req_id_int.to_bytes(32, byteorder='big')
message_hash = keccak(req_id_bytes)
signable_message = encode_defunct(primitive=message_hash)

recovered_address = Account.recover_message(signable_message, signature=signature_hex)
print(f"Recovered Address: {recovered_address}")

if recovered_address.lower() == ORACLE_ADDRESS.lower():
    print("SUCCESS: Recovered address matches Oracle Address!")
    exit(0)
else:
    print("FAILED: Recovered address does not match")
    exit(1)
