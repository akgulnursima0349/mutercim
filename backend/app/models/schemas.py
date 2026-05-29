from pydantic import BaseModel
from typing import Optional, Literal
from enum import Enum


class FileType(str, Enum):
    DOCUMENT = "document"
    VIDEO = "video"
    AUDIO = "audio"


class LanguageType(str, Enum):
    TURKISH = "tr"
    ENGLISH = "en"


class AnalysisResult(BaseModel):
    detected_language: str
    language_confidence: float
    sentiment: str
    sentiment_score: float
    formality_level: str  # akademik, resmi, günlük
    formality_score: float
    word_count: int
    sentence_count: int
    avg_word_length: float
    readability_score: float


class TranslationRequest(BaseModel):
    text: str
    source_lang: LanguageType
    target_lang: LanguageType


class TranslationResponse(BaseModel):
    original_text: str
    translated_text: str
    source_lang: str
    target_lang: str


class TranscriptResponse(BaseModel):
    text: str
    duration: Optional[float] = None
    language: Optional[str] = None


class ProcessingResponse(BaseModel):
    success: bool
    message: str
    text: Optional[str] = None
    transcript: Optional[TranscriptResponse] = None
    translation: Optional[TranslationResponse] = None
    analysis: Optional[AnalysisResult] = None
