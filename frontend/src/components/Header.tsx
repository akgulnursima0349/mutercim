import { Languages } from 'lucide-react';

const Header = () => {
  return (
    <header className="w-full py-6">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-4">
          <div className="p-3 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl shadow-lg shadow-primary-500/30">
            <Languages className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold gradient-text">Mütercim</h1>
            <p className="text-white/60 text-sm">Türkçe - İngilizce Çeviri & Analiz</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
