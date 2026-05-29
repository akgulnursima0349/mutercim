import whisper
import tempfile
import os
import io
import logging
from typing import Tuple
from pydub import AudioSegment
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class TranscriptionService:
    def __init__(self, model_name: str = "base"):
        # Local model as fallback
        self.model_name = model_name
        self._local_model = None
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))

    @property
    def local_model(self):
        if self._local_model is None:
            logging.info(f"Loading local Whisper model: {self.model_name}")
            self._local_model = whisper.load_model(self.model_name)
        return self._local_model

    def transcribe_audio(self, file_path: str, language: str = None) -> Tuple[str, float, str]:
        """
        Ses dosyasını metne çevirir. Önce Groq API'yi dener, hata alırsa yerel modeli kullanır.
        """
        try:
            # Try Groq API first (much faster and more accurate)
            with open(file_path, "rb") as file:
                transcription = self.client.audio.transcriptions.create(
                    file=(os.path.basename(file_path), file.read()),
                    model="whisper-large-v3-turbo",
                    language=language if language in ["tr", "en"] else None,
                    response_format="json",
                )
                text = transcription.text
                detected_language = language or "unknown"
        except Exception as e:
            logging.warning(f"Groq transcription failed, falling back to local: {e}")
            result = self.local_model.transcribe(file_path, language=language)
            text = result["text"]
            detected_language = result.get("language", "unknown")

        # Duration calculation
        try:
            audio = AudioSegment.from_file(file_path)
            duration = len(audio) / 1000.0
        except:
            duration = 0.0

        return text, duration, detected_language

    def transcribe_video(self, file_path: str) -> Tuple[str, float, str]:
        """
        Video dosyasından sesi çıkarıp metne çevirir
        """
        temp_audio = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
        temp_audio_path = temp_audio.name
        temp_audio.close()

        try:
            video = AudioSegment.from_file(file_path)
            video.export(temp_audio_path, format="wav")
            return self.transcribe_audio(temp_audio_path)
        finally:
            if os.path.exists(temp_audio_path):
                os.remove(temp_audio_path)


async def transcribe_audio_bytes(audio_bytes: bytes, language: str = None) -> Tuple[str, str]:
    """
    Transcribes audio from bytes using the TranscriptionService.
    """
    service = get_transcription_service()
    
    # Save to temp file
    temp_audio_file = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
    temp_audio_path = temp_audio_file.name

    try:
        temp_audio_file.write(audio_bytes)
        temp_audio_file.close()

        text, _, detected_language = service.transcribe_audio(temp_audio_path, language=language)
        
        # Filter common Whisper hallucinations
        hallucinations = [
            "Bu dizinin betimlemesi", 
            "Sesli Betimleme Derneği", 
            "TRT tarafından", 
            "Altyazı:",
            "Çeviri:",
            "İzlediğiniz için teşekkürler"
        ]
        
        for h in hallucinations:
            if h in text:
                logging.info(f"Filtered hallucination: {h}")
                text = text.replace(h, "").strip()
                
        return text, detected_language
    finally:
        if os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)
            

# Singleton instance
_transcription_service = None

def get_transcription_service(model_name: str = "base") -> TranscriptionService:
    global _transcription_service
    if _transcription_service is None:
        _transcription_service = TranscriptionService(model_name)
    return _transcription_service
