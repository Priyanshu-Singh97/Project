import requests
import json

url = "http://localhost:8000/register"
payload = {
    "name": "Test User",
    "email": "test_verify_321@example.com",
    "password": "Password123!"
}

print(f"Testing registration for: {payload['email']}")
try:
    r1 = requests.post(url, json=payload)
    print(f"1st try: Status {r1.status_code}, Response: {r1.text}")
    
    r2 = requests.post(url, json=payload)
    print(f"2nd try (duplicate): Status {r2.status_code}, Response: {r2.text}")
except Exception as e:
    print(f"Error connecting: {e}")
