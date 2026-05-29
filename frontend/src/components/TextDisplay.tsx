import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface TextDisplayProps {
  title: string;
  text: string;
  subtitle?: string;
}

const TextDisplay = ({ title, text, subtitle }: TextDisplayProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-white/50 text-sm">{subtitle}</p>}
        </div>
        <button
          onClick={handleCopy}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          title="Kopyala"
        >
          {copied ? (
            <Check className="w-5 h-5 text-green-400" />
          ) : (
            <Copy className="w-5 h-5 text-white/70 hover:text-white" />
          )}
        </button>
      </div>
      <div className="bg-black/20 rounded-xl p-4 max-h-64 overflow-y-auto">
        <p className="text-white/90 whitespace-pre-wrap leading-relaxed">{text}</p>
      </div>
    </div>
  );
};

export default TextDisplay;
