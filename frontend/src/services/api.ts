import axios from 'axios';

interface UploadResponse {
  success: boolean;
  text: string;
  filename: string;
  type: 'document' | 'video' | 'audio';
  duration?: number;
  detected_language?: string;
}

interface TranslationResponse {
  success: boolean;
  original_text: string;
  translated_text: string;
  source_lang: string;
  target_lang: string;
}

interface AnalysisResult {
  detected_language: string;
  language_confidence: number;
  sentiment: string;
  sentiment_score: number;
  formality_level: string;
  formality_score: number;
  word_count: number;
  sentence_count: number;
  avg_word_length: number;
  readability_score: number;
}

interface AnalysisResponse {
  success: boolean;
  analysis: AnalysisResult;
}

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const uploadDocument = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload/document', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const uploadMedia = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload/media', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const translateText = async (
  text: string,
  sourceLang: string = 'auto',
  targetLang: string = 'en'
): Promise<TranslationResponse> => {
  const response = await api.post('/translate', {
    text,
    source_lang: sourceLang,
    target_lang: targetLang,
  });

  return response.data;
};

export const analyzeText = async (text: string): Promise<AnalysisResponse> => {
  const response = await api.post('/analyze', { text });
  return response.data;
};

interface MeetSegment {
  speaker: string;
  text: string;
  start?: number;
  end?: number;
}

interface MeetTranscriptResponse {
  meeting_id: string;
  platform: string;
  segments: MeetSegment[];
}

export const getMeetStatus = async (): Promise<{ connected: boolean; vexa_url?: string }> => {
  const response = await api.get('/meet/status');
  return response.data;
};

export const connectMeet = async (vexaUrl: string, adminToken: string): Promise<void> => {
  await api.post('/meet/connect', { vexa_url: vexaUrl, admin_token: adminToken });
};

export const startMeetBot = async (
  meetingId: string,
  language: string = 'tr',
  botName: string = 'Mütercim Bot'
): Promise<{ botId: string; meetingId: string; status: string }> => {
  const response = await api.post('/meet/start', {
    meeting_id: meetingId,
    language,
    bot_name: botName,
  });
  return response.data;
};

export const getMeetTranscript = async (meetingId: string): Promise<MeetTranscriptResponse> => {
  const response = await api.get(`/meet/transcript/${meetingId}`);
  return response.data;
};

export const stopMeetBot = async (meetingId: string): Promise<void> => {
  await api.delete(`/meet/stop/${meetingId}`);
};

export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await api.get('/health');
    return response.data.status === 'healthy';
  } catch {
    return false;
  }
};
