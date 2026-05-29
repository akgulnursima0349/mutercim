import os
import tempfile
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from app.services.document import get_document_service
from app.services.transcription import get_transcription_service
from app.services.translation import get_translation_service
from app.services.analysis import get_analysis_service
from app.models.schemas import ProcessingResponse, TranscriptResponse, TranslationResponse

router = APIRouter(prefix="/api", tags=["upload"])

# Dosya boyutu limitleri (bytes)
MAX_DOCUMENT_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_VIDEO_SIZE = 25 * 1024 * 1024    # 25 MB
MAX_AUDIO_SIZE = 10 * 1024 * 1024    # 10 MB

# Desteklenen formatlar
DOCUMENT_EXTENSIONS = [".txt", ".pdf", ".docx", ".doc"]
VIDEO_EXTENSIONS = [".mp4", ".avi", ".mov", ".mkv", ".webm"]
AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg", ".flac"]


def get_file_extension(filename: str) -> str:
    return os.path.splitext(filename)[1].lower()


def validate_file(file: UploadFile, allowed_extensions: list, max_size: int):
    ext = get_file_extension(file.filename)
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Desteklenmeyen dosya formatı. Desteklenen formatlar: {', '.join(allowed_extensions)}"
        )


@router.post("/upload/document")
async def upload_document(file: UploadFile = File(...)):
    """Doküman yükle ve metin çıkar"""
    validate_file(file, DOCUMENT_EXTENSIONS, MAX_DOCUMENT_SIZE)

    # Geçici dosyaya kaydet
    ext = get_file_extension(file.filename)
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
        content = await file.read()

        # Boyut kontrolü
        if len(content) > MAX_DOCUMENT_SIZE:
            raise HTTPException(status_code=400, detail="Dosya boyutu 5 MB'dan büyük olamaz")

        temp_file.write(content)
        temp_path = temp_file.name

    try:
        document_service = get_document_service()
        text = document_service.extract_text(temp_path, ext)

        return JSONResponse({
            "success": True,
            "text": text,
            "filename": file.filename,
            "type": "document"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@router.post("/upload/media")
async def upload_media(file: UploadFile = File(...)):
    """Video veya ses dosyası yükle ve transkript et"""
    ext = get_file_extension(file.filename)

    # Video mu ses mi kontrol et
    if ext in VIDEO_EXTENSIONS:
        max_size = MAX_VIDEO_SIZE
        media_type = "video"
    elif ext in AUDIO_EXTENSIONS:
        max_size = MAX_AUDIO_SIZE
        media_type = "audio"
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Desteklenmeyen dosya formatı. Video: {', '.join(VIDEO_EXTENSIONS)}, Ses: {', '.join(AUDIO_EXTENSIONS)}"
        )

    # Geçici dosyaya kaydet
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
        content = await file.read()

        if len(content) > max_size:
            size_mb = max_size // (1024 * 1024)
            raise HTTPException(status_code=400, detail=f"Dosya boyutu {size_mb} MB'dan büyük olamaz")

        temp_file.write(content)
        temp_path = temp_file.name

    try:
        transcription_service = get_transcription_service()

        if media_type == "video":
            text, duration, language = transcription_service.transcribe_video(temp_path)
        else:
            text, duration, language = transcription_service.transcribe_audio(temp_path)

        return JSONResponse({
            "success": True,
            "text": text,
            "duration": duration,
            "detected_language": language,
            "filename": file.filename,
            "type": media_type
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@router.post("/translate")
async def translate_text(request: dict):
    """Metni çevir"""
    text = request.get("text", "")
    source_lang = request.get("source_lang", "auto")
    target_lang = request.get("target_lang", "en")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Çevrilecek metin boş olamaz")

    try:
        translation_service = get_translation_service()

        # Otomatik dil tespiti
        if source_lang == "auto":
            source_lang = translation_service.detect_language(text)

        # Hedef dili ayarla
        if source_lang == "tr":
            target_lang = "en"
        else:
            target_lang = "tr"

        translated = translation_service.translate(text, source_lang, target_lang)

        return JSONResponse({
            "success": True,
            "original_text": text,
            "translated_text": translated,
            "source_lang": source_lang,
            "target_lang": target_lang
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze")
async def analyze_text(request: dict):
    """Metin analizi yap"""
    text = request.get("text", "")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Analiz edilecek metin boş olamaz")

    try:
        analysis_service = get_analysis_service()
        result = analysis_service.analyze_text(text)

        return JSONResponse({
            "success": True,
            "analysis": result.model_dump()
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health")
async def health_check():
    """API sağlık kontrolü"""
    return {"status": "healthy", "service": "Mütercim API"}
