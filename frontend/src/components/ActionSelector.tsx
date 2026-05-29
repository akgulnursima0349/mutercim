import { Languages, BarChart3 } from 'lucide-react';
type ActionType = 'translate' | 'analyze';

interface ActionSelectorProps {
  onAction: (action: ActionType) => void;
  isLoading: boolean;
  hasText: boolean;
}

const ActionSelector = ({ onAction, isLoading, hasText }: ActionSelectorProps) => {
  const actions = [
    {
      type: 'translate' as ActionType,
      icon: Languages,
      title: 'Çeviri Yap',
      description: 'Türkçe ↔ İngilizce otomatik çeviri',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      type: 'analyze' as ActionType,
      icon: BarChart3,
      title: 'Analiz Et',
      description: 'Dil, duygu ve akademik analiz',
      color: 'from-purple-500 to-pink-500',
    },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto mt-6">
      <h3 className="text-lg font-semibold text-white text-center mb-4">
        Ne yapmak istiyorsunuz?
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.type}
              onClick={() => onAction(action.type)}
              disabled={isLoading || !hasText}
              className={`
                glass-card p-6 text-left transition-all duration-300 transform
                ${isLoading || !hasText
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:scale-105 hover:bg-white/20'}
              `}
            >
              <div
                className={`
                inline-flex p-3 rounded-xl bg-gradient-to-br ${action.color} shadow-lg mb-4
              `}
              >
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">{action.title}</h3>
              <p className="text-white/60 text-sm">{action.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ActionSelector;
