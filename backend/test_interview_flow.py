import requests
import sqlite3
import json

BASE_URL = "http://localhost:8000"
DB_PATH = "arjuna_interviews.db"

# 1. Ensure user is verified
email = "test_verify_321@example.com"
print(f"Verifying user {email} in DB...")
conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()
cursor.execute("UPDATE users SET is_verified = TRUE WHERE email = ?", (email,))
conn.commit()
conn.close()

# 2. Login
print("Logging in...")
login_response = requests.post(f"{BASE_URL}/token", data={
    "username": email,
    "password": "Password123!"
})
if login_response.status_code != 200:
    print(f"Login failed: {login_response.text}")
    exit(1)

token = login_response.json()["access_token"]
headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
print("Login successful.")

# 3. Test /start-interview/
print("Testing /start-interview/...")
start_res = requests.post(f"{BASE_URL}/start-interview/", json={"session_id": "test_session_123"}, headers=headers)
print(f"Status: {start_res.status_code}")
if start_res.status_code == 200:
    data = start_res.json()
    print("- Passed: Received response")
    print(f"- Formatted correctly (has animation): {'animation' in data}")
else:
    print(f"Failed: {start_res.text}")

# 4. Test /avatar/listening
print("\nTesting /avatar/listening...")
avatar_res = requests.post(f"{BASE_URL}/avatar/listening", json={"duration_ms": 5000, "session_id": "test_session_123"}, headers=headers)
print(f"Status: {avatar_res.status_code}")
if avatar_res.status_code == 200:
    data = avatar_res.json()
    print("- Passed: Received behaviors")
    print(f"- Number of behaviors generated: {len(data.get('visemes', []))}")
else:
    print(f"Failed: {avatar_res.text}")
