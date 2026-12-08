import os
os.environ.setdefault("SECRET_KEY", "test-secret-key-with-enough-length")
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_medivo.db")
from fastapi.testclient import TestClient
from app.main import app
client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_register_and_me():
    import uuid
    email = f"{uuid.uuid4().hex}@example.test"
    response = client.post("/api/auth/register", json={"full_name":"Test User","email":email,"password":"StrongPass123"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    me = client.get("/api/users/me", headers={"Authorization":f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == email
