import {
  Globe,
  Heart,
  GraduationCap,
  FileText,
  AlignLeft,
  BookOpen,
} from 'lucide-react';
interface AnalysisResult { detected_language: string; language_confidence: number; sentiment: string; sentiment_score: number; formality_level: string; formality_score: number; word_count: number; sentence_count: number; avg_word_length: number; readability_score: number; }

interface AnalysisDisplayProps {
  analysis: AnalysisResult;
}

const AnalysisDisplay = ({ analysis }: AnalysisDisplayProps) => {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'pozitif':
        return 'from-green-500 to-emerald-500';
      case 'negatif':
        return 'from-red-500 to-rose-500';
      default:
        return 'from-gray-500 to-slate-500';
    }
  };

  const getFormalityColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'akademik':
        return 'from-purple-500 to-indigo-500';
      case 'resmi':
        return 'from-blue-500 to-cyan-500';
      default:
        return 'from-orange-500 to-amber-500';
    }
  };

  const stats = [
    {
      icon: Globe,
      label: 'Tespit Edilen Dil',
      value: analysis.detected_language,
      subvalue: `%${Math.round(analysis.language_confidence * 100)} güven`,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Heart,
      label: 'Duygu Analizi',
      value: analysis.sentiment,
      subvalue: `Skor: ${analysis.sentiment_score.toFixed(2)}`,
      color: getSentimentColor(analysis.sentiment),
    },
    {
      icon: GraduationCap,
      label: 'Dil Seviyesi',
      value: analysis.formality_level,
      subvalue: `Skor: ${(analysis.formality_score * 100).toFixed(0)}%`,
      color: getFormalityColor(analysis.formality_level),
    },
    {
      icon: BookOpen,
      label: 'Okunabilirlik',
      value: `${analysis.readability_score}/100`,
      subvalue: analysis.readability_score > 60 ? 'Kolay' : analysis.readability_score > 30 ? 'Orta' : 'Zor',
      color: 'from-teal-500 to-green-500',
    },
  ];

  const textStats = [
    { icon: FileText, label: 'Kelime Sayısı', value: analysis.word_count },
    { icon: AlignLeft, label: 'Cümle Sayısı', value: analysis.sentence_count },
    { icon: BookOpen, label: 'Ort. Kelime Uzunluğu', value: `${analysis.avg_word_length} karakter` },
  ];

  return (
    <div className="glass-card p-6">
      <h3 className="text-xl font-semibold text-white mb-6">Analiz Sonuçları</h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-black/20 rounded-xl p-4">
              <div
                className={`inline-flex p-2 rounded-lg bg-gradient-to-br ${stat.color} mb-3`}
              >
                <Icon className="w-4 h-4 text-white" />
              </div>
              <p className="text-white/50 text-xs mb-1">{stat.label}</p>
              <p className="text-white font-semibold">{stat.value}</p>
              <p className="text-white/40 text-xs">{stat.subvalue}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-black/20 rounded-xl p-4">
        <h4 className="text-white/70 text-sm font-medium mb-3">Metin İstatistikleri</h4>
        <div className="grid grid-cols-3 gap-4">
          {textStats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-white/50" />
                <div>
                  <p className="text-white/50 text-xs">{stat.label}</p>
                  <p className="text-white font-medium">{stat.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AnalysisDisplay;
