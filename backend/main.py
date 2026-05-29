from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from app.routers import upload, live, meet

# Environment variables yükle
load_dotenv()

# FastAPI uygulaması
app = FastAPI(
    title="Mütercim API",
    description="Türkçe-İngilizce çeviri ve metin analiz API'si",
    version="1.0.0"
)

# CORS ayarları
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router'ları ekle
app.include_router(upload.router)
app.include_router(live.router)
app.include_router(meet.router)


@app.get("/")
async def root():
    return {
        "message": "Mütercim API'sine hoş geldiniz!",
        "version": "1.0.0",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
