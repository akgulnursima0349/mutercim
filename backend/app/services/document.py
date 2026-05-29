import os
import tempfile
from typing import Optional
from docx import Document
from PyPDF2 import PdfReader


class DocumentService:
    def __init__(self):
        self.supported_extensions = [".txt", ".pdf", ".docx", ".doc"]

    def extract_text(self, file_path: str, file_extension: str) -> str:
        """
        Doküman dosyasından metin çıkarır
        """
        extension = file_extension.lower()

        if extension == ".txt":
            return self._extract_from_txt(file_path)
        elif extension == ".pdf":
            return self._extract_from_pdf(file_path)
        elif extension in [".docx", ".doc"]:
            return self._extract_from_docx(file_path)
        else:
            raise ValueError(f"Desteklenmeyen dosya formatı: {extension}")

    def _extract_from_txt(self, file_path: str) -> str:
        """TXT dosyasından metin çıkar"""
        encodings = ['utf-8', 'utf-16', 'latin-1', 'cp1254']  # cp1254 Türkçe için

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    return f.read()
            except (UnicodeDecodeError, UnicodeError):
                continue

        raise ValueError("Dosya okunamadı - desteklenmeyen karakter kodlaması")

    def _extract_from_pdf(self, file_path: str) -> str:
        """PDF dosyasından metin çıkar"""
        reader = PdfReader(file_path)
        text_parts = []

        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)

        return "\n".join(text_parts)

    def _extract_from_docx(self, file_path: str) -> str:
        """DOCX dosyasından metin çıkar"""
        doc = Document(file_path)
        text_parts = []

        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text)

        return "\n".join(text_parts)

    def is_supported(self, filename: str) -> bool:
        """Dosya formatının desteklenip desteklenmediğini kontrol et"""
        ext = os.path.splitext(filename)[1].lower()
        return ext in self.supported_extensions


# Singleton instance
_document_service = None

def get_document_service() -> DocumentService:
    global _document_service
    if _document_service is None:
        _document_service = DocumentService()
    return _document_service
