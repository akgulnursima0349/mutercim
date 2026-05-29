import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Video, Music, X } from 'lucide-react';
type FileType = 'document' | 'media';

interface FileUploaderProps {
  fileType: FileType;
  file: File | null;
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
  isLoading: boolean;
}

const FileUploader = ({
  fileType,
  file,
  onFileSelect,
  onFileRemove,
  isLoading,
}: FileUploaderProps) => {
  const acceptedTypes =
    fileType === 'document'
      ? {
          'text/plain': ['.txt'],
          'application/pdf': ['.pdf'],
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
          'application/msword': ['.doc'],
        }
      : {
          'video/*': ['.mp4', '.avi', '.mov', '.mkv', '.webm'],
          'audio/*': ['.mp3', '.wav', '.m4a', '.ogg', '.flac'],
        };

  const maxSize = fileType === 'document' ? 5 * 1024 * 1024 : 25 * 1024 * 1024;

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFileSelect(acceptedFiles[0]);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes,
    maxSize,
    multiple: false,
    disabled: isLoading,
  });

  const getFileIcon = () => {
    if (!file) return Upload;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (['mp4', 'avi', 'mov', 'mkv', 'webm'].includes(ext || '')) return Video;
    if (['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(ext || '')) return Music;
    return FileText;
  };

  const FileIcon = getFileIcon();

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {!file ? (
        <div
          {...getRootProps()}
          className={`
            glass-card p-12 text-center cursor-pointer transition-all duration-300
            ${isDragActive
              ? 'border-primary-500 bg-primary-500/10 scale-105'
              : 'hover:border-primary-500/50 hover:bg-white/5'}
            ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl shadow-lg">
              <Upload className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">
                {isDragActive ? 'Dosyayı bırakın...' : 'Dosya yüklemek için tıklayın veya sürükleyin'}
              </p>
              <p className="text-white/50 text-sm mt-2">
                {fileType === 'document'
                  ? 'PDF, DOCX, TXT (max 5 MB)'
                  : 'MP4, MP3, WAV ve diğerleri (max 25 MB)'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl">
                <FileIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-white font-medium truncate max-w-xs">{file.name}</p>
                <p className="text-white/50 text-sm">{formatFileSize(file.size)}</p>
              </div>
            </div>
            {!isLoading && (
              <button
                onClick={onFileRemove}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white/70 hover:text-white" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
