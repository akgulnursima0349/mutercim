import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()


class TranslationService:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "llama-3.3-70b-versatile"

    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        """
        Metni kaynak dilden hedef dile çevirir
        """
        lang_names = {
            "tr": "Turkish",
            "en": "English"
        }

        source_name = lang_names.get(source_lang, source_lang)
        target_name = lang_names.get(target_lang, target_lang)

        prompt = f"""Translate following text from {source_name} to {target_name}.
         
Text: \"{text}\"

Instructions:
1. Provide a natural, fluent, and conversational translation.
2. If the text is a fragment or incomplete sentence (common in live speech), translate it as is without adding extra context.
3. Use a consistent and friendly tone. For Turkish, use the appropriate informal or neutral forms unless the context clearly implies high formality.
4. Output ONLY the translated text.

Translation:"""

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a world-class professional translator specializing in English and Turkish. Your goal is to provide translations that sound like a native speaker of the target language would say them in a real-time conversation. Avoid literal, word-for-word translations that sound robotic."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.2,
            max_tokens=2048
        )

        return response.choices[0].message.content.strip()

    def detect_language(self, text: str) -> str:
        """
        Metnin dilini tespit eder (tr veya en)
        """
        from langdetect import detect

        try:
            lang = detect(text)
            if lang in ["tr", "en"]:
                return lang
            # Türkçe veya İngilizce değilse, LLM ile kontrol et
            return self._detect_with_llm(text)
        except:
            return self._detect_with_llm(text)

    def _detect_with_llm(self, text: str) -> str:
        """
        LLM ile dil tespiti
        """
        prompt = f"""Analyze the following text and determine if it's in Turkish or English.
Reply with only "tr" for Turkish or "en" for English.

Text: {text[:500]}

Language code:"""

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "user", "content": prompt}
            ],
            temperature=0,
            max_tokens=5
        )

        result = response.choices[0].message.content.strip().lower()
        return "tr" if "tr" in result else "en"


# Singleton instance
_translation_service = None

def get_translation_service() -> TranslationService:
    global _translation_service
    if _translation_service is None:
        _translation_service = TranslationService()
    return _translation_service
