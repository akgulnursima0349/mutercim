import { FileText, Video, Mic, MonitorPlay } from 'lucide-react';

export type FileType = 'document' | 'media' | 'live' | 'meet';

interface FileTypeSelectorProps {
  selectedType: FileType | null;
  onSelect: (type: FileType) => void;
}

const FileTypeSelector = ({ selectedType, onSelect }: FileTypeSelectorProps) => {
  const options = [
    {
      type: 'document' as FileType,
      icon: FileText,
      title: 'Doküman',
      description: 'PDF, DOCX, TXT',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      type: 'media' as FileType,
      icon: Video,
      title: 'Video / Ses',
      description: 'MP4, MP3, WAV',
      color: 'from-purple-500 to-pink-500',
    },
    {
      type: 'live' as FileType,
      icon: Mic,
      title: 'Canlı Transkripsiyon',
      description: 'Mikrofondan anlık çeviri',
      color: 'from-green-500 to-emerald-500',
    },
    {
      type: 'meet' as FileType,
      icon: MonitorPlay,
      title: 'Google Meet',
      description: 'Toplantıyı otomatik transkript et',
      color: 'from-orange-500 to-red-500',
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h2 className="text-xl font-semibold text-white text-center mb-6">
        Nasıl başlamak istersiniz?
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = selectedType === option.type;
          return (
            <button
              key={option.type}
              onClick={() => onSelect(option.type)}
              className={`glass-card p-6 text-left transition-all hover:scale-105 ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
            >
              <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${option.color} shadow-lg mb-4`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">{option.title}</h3>
              <p className="text-white/60 text-sm">{option.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FileTypeSelector;

