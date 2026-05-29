import { useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import {
  Header,
  FileTypeSelector,
  FileUploader,
  ActionSelector,
  TextDisplay,
  AnalysisDisplay,
  LoadingSpinner,
  LiveTranscription,
  MeetTranscription,
} from './components';
import type { FileType } from './components/FileTypeSelector'; // Import type from component
import { uploadDocument, uploadMedia, translateText, analyzeText } from './services/api';

type ActionType = 'translate' | 'analyze';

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

function App() {
  const [step, setStep] = useState<'select' | 'upload' | 'process' | 'result' | 'live' | 'meet'>('select');
  const [fileType, setFileType] = useState<FileType | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<ActionType | null>(null);

  const handleFileTypeSelect = (type: FileType) => {
    setFileType(type);
    if (type === 'live') {
      setStep('live');
    } else if (type === 'meet') {
      setStep('meet');
    } else {
      setStep('upload');
    }
    setError(null);
  };

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setIsLoading(true);

    try {
      if (fileType === 'document') {
        setLoadingMessage('Doküman işleniyor...');
        const response = await uploadDocument(selectedFile);
        setExtractedText(response.text);
      } else if (fileType === 'media') {
        setLoadingMessage('Medya dosyası transkript ediliyor... Bu işlem biraz zaman alabilir.');
        const response = await uploadMedia(selectedFile);
        setExtractedText(response.text);
      }
      setStep('process');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Dosya yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleFileRemove = () => {
    setFile(null);
    setExtractedText('');
    setError(null);
  };

  const handleAction = async (action: ActionType) => {
    setIsLoading(true);
    setError(null);
    setLastAction(action);

    try {
      if (action === 'translate') {
        setLoadingMessage('Çeviri yapılıyor...');
        const response = await translateText(extractedText);
        setTranslatedText(response.translated_text);
      } else {
        setLoadingMessage('Metin analiz ediliyor...');
        const response = await analyzeText(extractedText);
        setAnalysis(response.analysis);
      }
      setStep('result');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'İşlem sırasında bir hata oluştu');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleLiveTranscriptionComplete = (text: string) => {
    setExtractedText(text);
    setStep('process');
    // We can also set the fileType here if we want to track the source
    setFileType('live'); 
    setFile(null); // No actual file associated with live transcription
  };

  const handleMeetTranscriptionComplete = (text: string) => {
    setExtractedText(text);
    setStep('process');
    setFileType('meet');
    setFile(null);
  };

  const handleBack = () => {
    if (step === 'upload' || step === 'live' || step === 'meet') {
      setStep('select');
      setFileType(null);
      setFile(null);
    } else if (step === 'process') {
      setStep('upload');
      setExtractedText('');
    } else if (step === 'result') {
      setStep('process');
      setTranslatedText('');
      setAnalysis(null);
    }
    setError(null);
  };

  const handleReset = () => {
    setStep('select');
    setFileType(null);
    setFile(null);
    setExtractedText('');
    setTranslatedText('');
    setAnalysis(null);
    setError(null);
    setLastAction(null);
  };

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {step !== 'select' && (
          <div className="flex items-center justify-between max-w-4xl mx-auto mb-8">
            <button
              onClick={handleBack}
              disabled={isLoading}
              className="flex items-center gap-2 text-white/70 hover:text-white transition-colors disabled:opacity-50"
            >
              <ArrowLeft className="w-5 h-5" />
              Geri
            </button>
            <button
              onClick={handleReset}
              disabled={isLoading}
              className="flex items-center gap-2 text-white/70 hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw className="w-5 h-5" />
              Baştan Başla
            </button>
          </div>
        )}

        {error && (
          <div className="max-w-2xl mx-auto mb-6">
            <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 text-red-200">
              {error}
            </div>
          </div>
        )}

        {isLoading && <LoadingSpinner message={loadingMessage} />}

        {!isLoading && (
          <>
            {step === 'select' && (
              <FileTypeSelector
                selectedType={fileType}
                onSelect={handleFileTypeSelect}
              />
            )}
            
            {step === 'live' && <LiveTranscription onTranscriptionComplete={handleLiveTranscriptionComplete} />}

            {step === 'meet' && <MeetTranscription onTranscriptionComplete={handleMeetTranscriptionComplete} />}

            {step === 'upload' && fileType && (
              <FileUploader
                fileType={fileType}
                file={file}
                onFileSelect={handleFileSelect}
                onFileRemove={handleFileRemove}
                isLoading={isLoading}
              />
            )}

            {step === 'process' && (
              <div className="space-y-6">
                <div className="max-w-2xl mx-auto">
                  <TextDisplay
                    title="Çıkarılan Metin"
                    text={extractedText}
                    subtitle={file?.name}
                  />
                </div>
                <ActionSelector
                  onAction={handleAction}
                  isLoading={isLoading}
                  hasText={!!extractedText}
                />
              </div>
            )}

            {step === 'result' && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <TextDisplay
                    title="Orijinal Metin"
                    text={extractedText}
                    subtitle={file?.name}
                  />
                  {lastAction === 'translate' && translatedText && (
                    <TextDisplay
                      title="Çeviri"
                      text={translatedText}
                    />
                  )}
                </div>
                {lastAction === 'analyze' && analysis && (
                  <AnalysisDisplay analysis={analysis} />
                )}

                <div className="flex justify-center gap-4 pt-4">
                  <button
                    onClick={() => {
                      setStep('process');
                      setTranslatedText('');
                      setAnalysis(null);
                    }}
                    className="btn-secondary"
                  >
                    Başka İşlem Yap
                  </button>
                  <button onClick={handleReset} className="btn-primary">
                    Yeni Dosya Yükle
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="text-center py-6 text-white/30 text-sm">
        <p>Mütercim - Türkçe & İngilizce Çeviri Platformu</p>
      </footer>
    </div>
  );
}

export default App;
