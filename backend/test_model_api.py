import urllib.request
import json
import sys

BASE = "http://127.0.0.1:8000"

def api_call(method, path, body=None, token=None):
    """Goi API va tra ve response."""
    url = BASE + path
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        r = urllib.request.urlopen(req)
        return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

print("=" * 50)
print("TEST: GET /api/model/status")
status, data = api_call("GET", "/api/model/status")
print(f"Status: {status}")
print(f"Response: {data}")

print("=" * 50)
print("TEST: Login to get token")
status, data = api_call("POST", "/api/auth/login", {"username": "gv01", "password": "123456"})
token = data.get("access_token")
print("Login successful, got token" if token else "Failed to get token")

if token:
    print("=" * 50)
    print("TEST: POST /api/generate")
    status, data = api_call("POST", "/api/generate", {"n_samples": 2}, token=token)
    print(f"Status: {status}")
    if status == 200:
        print(f"Response (keys): {list(data.keys())}")
        print(f"Generated {len(data.get('data', []))} samples.")
    else:
        print(f"Error Response: {data}")
