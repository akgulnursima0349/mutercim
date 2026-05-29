import json
import os
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path

router = APIRouter(prefix="/api/meet", tags=["meet"])

# Otomatik oluşturulan token'ı backend klasöründe sakla
SESSION_FILE = Path(__file__).parent.parent.parent / ".vexa_session.json"


def _load_session() -> dict:
    if SESSION_FILE.exists():
        try:
            return json.loads(SESSION_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {}


def _save_session(data: dict):
    SESSION_FILE.write_text(json.dumps(data), encoding="utf-8")


def _get_config() -> tuple[str, str]:
    """.env öncelikli, yoksa session dosyasından okur."""
    env_url = os.getenv("VEXA_URL", "")
    env_key = os.getenv("VEXA_API_KEY", "")
    if env_url and env_key:
        return env_url, env_key

    session = _load_session()
    if session.get("vexa_url") and session.get("api_key"):
        return session["vexa_url"], session["api_key"]

    raise HTTPException(status_code=503, detail="not_configured")


# ── Setup endpoint'leri ────────────────────────────────────────────────────────

@router.get("/status")
async def get_status():
    """Vexa bağlantısını kontrol eder."""
    try:
        url, _ = _get_config()
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{url}/", timeout=5)
            if resp.status_code == 200:
                return {"connected": True, "vexa_url": url}
    except HTTPException:
        pass
    except Exception:
        pass
    return {"connected": False}


class ConnectRequest(BaseModel):
    vexa_url: str = "http://localhost:8056"
    admin_token: str


@router.post("/connect")
async def connect(request: ConnectRequest):
    """Admin token ile Vexa'ya bağlanır, kullanıcı oluşturur, API token'ı saklar."""
    async with httpx.AsyncClient() as client:
        try:
            admin_headers = {
                "x-admin-api-key": request.admin_token,
                "Content-Type": "application/json",
            }

            resp = await client.post(
                f"{request.vexa_url}/admin/users",
                headers=admin_headers,
                json={"email": "mutercim@mutercim.app", "name": "Mutercim"},
                timeout=10,
            )

            # Kullanıcı ID'sini al (200 = yeni, 409 = zaten var)
            if resp.status_code == 200:
                user_id = resp.json().get("id")
            elif resp.status_code == 409:
                body = resp.json() if resp.text else {}
                user_id = body.get("id") or body.get("userId")
            else:
                raise HTTPException(status_code=resp.status_code, detail=resp.text)

            if not user_id:
                raise HTTPException(status_code=500, detail="Kullanıcı ID alınamadı")

            # Token üret
            token_resp = await client.post(
                f"{request.vexa_url}/admin/users/{user_id}/tokens",
                headers=admin_headers,
                timeout=10,
            )
            token_resp.raise_for_status()
            api_key: str | None = token_resp.json().get("token")

            if not api_key:
                raise HTTPException(status_code=500, detail="API token alınamadı")

            _save_session({"vexa_url": request.vexa_url, "api_key": api_key})
            return {"success": True, "message": "Vexa bağlantısı kuruldu"}

        except HTTPException:
            raise
        except httpx.RequestError as e:
            raise HTTPException(
                status_code=503,
                detail=f"Vexa servisine bağlanılamadı. Docker çalışıyor mu? ({e})",
            )


# ── Bot endpoint'leri ──────────────────────────────────────────────────────────

class StartBotRequest(BaseModel):
    meeting_id: str
    language: str = "tr"
    bot_name: str = "Mütercim Bot"


@router.post("/start")
async def start_bot(request: StartBotRequest):
    vexa_url, api_key = _get_config()
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{vexa_url}/bots",
                headers={"X-API-Key": api_key},
                json={
                    "platform": "google_meet",
                    "native_meeting_id": request.meeting_id,
                    "language": request.language,
                    "bot_name": request.bot_name,
                },
                timeout=30,
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=str(e))


@router.get("/transcript/{meeting_id}")
async def get_transcript(meeting_id: str):
    vexa_url, api_key = _get_config()
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{vexa_url}/transcripts/google_meet/{meeting_id}",
                headers={"X-API-Key": api_key},
                timeout=10,
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=str(e))


@router.delete("/stop/{meeting_id}")
async def stop_bot(meeting_id: str):
    vexa_url, api_key = _get_config()
    async with httpx.AsyncClient() as client:
        try:
            response = await client.delete(
                f"{vexa_url}/bots/google_meet/{meeting_id}",
                headers={"X-API-Key": api_key},
                timeout=10,
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
        except httpx.RequestError as e:
            raise HTTPException(status_code=503, detail=str(e))
