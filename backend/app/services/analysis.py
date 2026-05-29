import os
import re
from groq import Groq
from dotenv import load_dotenv
from langdetect import detect, detect_langs
from textblob import TextBlob
from app.models.schemas import AnalysisResult

load_dotenv()


class AnalysisService:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "llama-3.3-70b-versatile"

    def analyze_text(self, text: str) -> AnalysisResult:
        """
        Metni kapsamlı analiz eder
        """
        # Temel istatistikler
        word_count = len(text.split())
        sentences = re.split(r'[.!?]+', text)
        sentence_count = len([s for s in sentences if s.strip()])
        words = text.split()
        avg_word_length = sum(len(word) for word in words) / max(len(words), 1)

        # Dil tespiti
        detected_lang, lang_confidence = self._detect_language(text)

        # Duygu analizi
        sentiment, sentiment_score = self._analyze_sentiment(text, detected_lang)

        # Formalite/Akademik dil analizi
        formality_level, formality_score = self._analyze_formality(text, detected_lang)

        # Okunabilirlik skoru
        readability_score = self._calculate_readability(text, avg_word_length, sentence_count, word_count)

        return AnalysisResult(
            detected_language="Türkçe" if detected_lang == "tr" else "İngilizce",
            language_confidence=lang_confidence,
            sentiment=sentiment,
            sentiment_score=sentiment_score,
            formality_level=formality_level,
            formality_score=formality_score,
            word_count=word_count,
            sentence_count=sentence_count,
            avg_word_length=round(avg_word_length, 2),
            readability_score=readability_score
        )

    def _detect_language(self, text: str) -> tuple:
        """Dil tespiti ve güven skoru"""
        try:
            langs = detect_langs(text)
            for lang in langs:
                if lang.lang in ["tr", "en"]:
                    return lang.lang, round(lang.prob, 2)
            return "en", 0.5
        except:
            return "en", 0.5

    def _analyze_sentiment(self, text: str, lang: str) -> tuple:
        """Duygu analizi"""
        prompt = f"""Analyze the sentiment of the following text.
Rate it on a scale from -1 (very negative) to 1 (very positive).
Respond in JSON format: {{"sentiment": "positive/negative/neutral", "score": 0.0}}

Text: {text[:1000]}

JSON Response:"""

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a sentiment analysis expert. Always respond with valid JSON only."
                    },
                    {"role": "user", "content": prompt}
                ],
                temperature=0,
                max_tokens=100
            )

            import json
            result = json.loads(response.choices[0].message.content.strip())

            sentiment_map = {
                "positive": "Pozitif",
                "negative": "Negatif",
                "neutral": "Nötr"
            }

            return sentiment_map.get(result.get("sentiment", "neutral"), "Nötr"), float(result.get("score", 0))
        except:
            # Fallback: TextBlob ile analiz (İngilizce için)
            if lang == "en":
                blob = TextBlob(text)
                polarity = blob.sentiment.polarity
                if polarity > 0.1:
                    return "Pozitif", round(polarity, 2)
                elif polarity < -0.1:
                    return "Negatif", round(polarity, 2)
                else:
                    return "Nötr", round(polarity, 2)
            return "Nötr", 0.0

    def _analyze_formality(self, text: str, lang: str) -> tuple:
        """Formalite/Akademik dil analizi"""
        prompt = f"""Analyze the formality level of the following text.
Determine if it's:
- "akademik" (academic/scientific)
- "resmi" (formal/professional)
- "günlük" (casual/informal)

Also rate the formality on a scale from 0 (very casual) to 1 (very academic/formal).

Respond in JSON format: {{"level": "akademik/resmi/günlük", "score": 0.0}}

Text: {text[:1000]}

JSON Response:"""

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a linguistic expert analyzing text formality. Always respond with valid JSON only."
                    },
                    {"role": "user", "content": prompt}
                ],
                temperature=0,
                max_tokens=100
            )

            import json
            result = json.loads(response.choices[0].message.content.strip())

            level = result.get("level", "günlük")
            if level not in ["akademik", "resmi", "günlük"]:
                level = "günlük"

            return level.capitalize(), float(result.get("score", 0.5))
        except:
            return "Günlük", 0.5

    def _calculate_readability(self, text: str, avg_word_length: float, sentence_count: int, word_count: int) -> float:
        """Okunabilirlik skoru hesapla (0-100)"""
        if sentence_count == 0 or word_count == 0:
            return 50.0

        avg_sentence_length = word_count / sentence_count

        # Basitleştirilmiş Flesch-Kincaid benzeri formül
        # Düşük kelime uzunluğu ve kısa cümleler = yüksek okunabilirlik
        score = 100 - (avg_word_length * 10) - (avg_sentence_length * 2)
        score = max(0, min(100, score))

        return round(score, 1)


# Singleton instance
_analysis_service = None

def get_analysis_service() -> AnalysisService:
    global _analysis_service
    if _analysis_service is None:
        _analysis_service = AnalysisService()
    return _analysis_service
