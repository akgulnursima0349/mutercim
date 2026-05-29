export type FileType = 'document' | 'media';
export type ActionType = 'translate' | 'analyze';

export interface UploadResponse {
  success: boolean;
  text: string;
  filename: string;
  type: 'document' | 'video' | 'audio';
  duration?: number;
  detected_language?: string;
}

export interface TranslationResponse {
  success: boolean;
  original_text: string;
  translated_text: string;
  source_lang: string;
  target_lang: string;
}

export interface AnalysisResult {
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

export interface AnalysisResponse {
  success: boolean;
  analysis: AnalysisResult;
}
