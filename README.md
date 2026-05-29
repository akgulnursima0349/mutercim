# Mütercim

Türkçe - İngilizce çeviri ve metin analiz platformu.

## Özellikler

- **Doküman İşleme**: PDF, DOCX, TXT dosyalarından metin çıkarma
- **Ses/Video Transkript**: MP3, MP4 ve diğer medya dosyalarını metne çevirme (Whisper)
- **Canlı Transkripsiyon**: Mikrofondan anlık konuşma → metin
- **Google Meet Botu**: Toplantıya otomatik bot katılır, konuşmaları canlı transkript eder
- **Çeviri**: Türkçe ↔ İngilizce otomatik çeviri (Llama 3.1)
- **Metin Analizi**: Dil tespiti, duygu analizi, okunabilirlik skoru ve daha fazlası

## Teknolojiler

### Backend
- Python 3.10+ / FastAPI
- OpenAI Whisper (transkript)
- Groq API + Llama 3.1 (çeviri ve analiz)

### Frontend
- React 18 + TypeScript / Tailwind CSS / Vite

### Google Meet Botu (Docker)
- Headless Chromium + Playwright (bot)
- AssemblyAI (konuşma tanıma)
- PostgreSQL + Redis

---

## Kurulum

### Gereksinimler

- Python 3.10+
- Node.js 18+
- Docker Desktop
- [Groq API Key](https://console.groq.com) (ücretsiz)
- [AssemblyAI API Key](https://www.assemblyai.com/dashboard) (Google Meet botu için)

---

### 1. Repoyu klonla

```bash
git clone https://github.com/kullanici/mutercim.git
cd mutercim
```

---

### 2. Backend

```bash
cd backend

# Virtual environment oluştur ve aktifleştir
python -m venv venv
source venv/bin/activate        # Linux/macOS
venv\Scripts\activate           # Windows

# Bağımlılıkları yükle
pip install -r requirements.txt

# .env dosyasını oluştur
cp .env.example .env
# .env içine GROQ_API_KEY değerini yaz
```

#### FFmpeg Kurulumu (Whisper için gerekli)

```bash
# Windows
choco install ffmpeg

# macOS
brew install ffmpeg

# Linux
sudo apt install ffmpeg
```

---

### 3. Frontend

```bash
cd frontend
npm install
```

---

### 4. Google Meet Botu (isteğe bağlı)

Google Meet transkripsiyon özelliği için Docker gereklidir.

```bash
cd meet-bot

# .env dosyasını oluştur
cp .env.example .env
```

`.env` dosyasını düzenle:

```env
ADMIN_API_TOKEN=istedigin-bir-token-gir
ASSEMBLYAI_API_KEY=assemblyai-api-key-buraya
POSTGRES_PASSWORD=guclu-bir-sifre
```

Docker servislerini başlat:

```bash
docker compose up -d
```

---

## Çalıştırma

### Backend (Port 8000)

```bash
cd backend
source venv/bin/activate   # Windows: venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend (Port 5173)

```bash
cd frontend
npm run dev
```

Tarayıcıda `http://localhost:5173` adresine git.

---

## Google Meet Botu — İlk Kurulum

Bot servisleri çalıştırıldıktan sonra, ilk kullanımda tek seferlik bir bağlantı adımı vardır:

1. Frontend'de **"Google Meet"** kartına tıkla
2. Bağlantı formunda şunları gir:
   - **Vexa URL**: `http://localhost:8056` (değiştirme)
   - **Admin Token**: `meet-bot/.env` dosyasındaki `ADMIN_API_TOKEN` değeri
3. **Bağlan** butonuna tıkla

Bağlantı kurulunca bir daha sorulmaz. Artık:

1. Google Meet'te toplantı oluştur
2. Meeting kodunu gir (örn: `abc-defg-hij`)
3. **Botu Başlat** — bot toplantıya katılır
4. Konuşmalar canlı olarak transkript edilir
5. **Botu Durdur** → transkript metni Mütercim'e aktarılır → çeviri/analiz yapılabilir

> **Not:** Bot toplantıya katıldığında host tarafından kabul edilmesi gerekebilir.

---

## Kullanım

| Mod | Açıklama |
|-----|----------|
| Doküman | PDF, DOCX veya TXT yükle → metin çıkar → çevir veya analiz et |
| Video / Ses | MP4, MP3 vb. yükle → Whisper ile transkript → çevir veya analiz et |
| Canlı Transkripsiyon | Mikrofonu aç → anlık konuşma → çevir veya analiz et |
| Google Meet | Toplantı kodunu gir → bot katılır → transkript → çevir veya analiz et |

---

## Dosya Limitleri

| Tür | Maksimum Boyut | Desteklenen Formatlar |
|-----|----------------|----------------------|
| Doküman | 5 MB | PDF, DOCX, TXT |
| Video | 25 MB | MP4, AVI, MOV, MKV, WEBM |
| Ses | 10 MB | MP3, WAV, M4A, OGG, FLAC |

---

## API Endpoints

| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/api/upload/document` | POST | Doküman yükle |
| `/api/upload/media` | POST | Video/Ses yükle |
| `/api/translate` | POST | Metin çevir |
| `/api/analyze` | POST | Metin analizi |
| `/api/meet/status` | GET | Bot servisi bağlantı durumu |
| `/api/meet/connect` | POST | Bot servisine bağlan |
| `/api/meet/start` | POST | Toplantıya bot başlat |
| `/api/meet/transcript/{id}` | GET | Canlı transkript al |
| `/api/meet/stop/{id}` | DELETE | Botu durdur |

---

## Lisans

MIT License
