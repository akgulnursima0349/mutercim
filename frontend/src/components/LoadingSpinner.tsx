import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  message?: string;
}

const LoadingSpinner = ({ message = 'İşleniyor...' }: LoadingSpinnerProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-accent-500 rounded-full blur-xl opacity-50 animate-pulse" />
        <div className="relative p-4 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
      </div>
      <p className="mt-4 text-white/70 animate-pulse">{message}</p>
    </div>
  );
};

export default LoadingSpinner;
