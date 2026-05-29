import { useState, useRef, useEffect } from 'react';
import { Video, StopCircle, Play, RefreshCw, CheckCircle, Link, KeyRound } from 'lucide-react';
import { getMeetStatus, connectMeet, startMeetBot, getMeetTranscript, stopMeetBot } from '../services/api';

interface Segment {
  speaker: string;
  text: string;
  start?: number;
  end?: number;
}

interface MeetTranscriptionProps {
  onTranscriptionComplete: (text: string) => void;
}

type Phase = 'checking' | 'connect' | 'form' | 'active' | 'stopping';

const MeetTranscription: React.FC<MeetTranscriptionProps> = ({ onTranscriptionComplete }) => {
  const [phase, setPhase] = useState<Phase>('checking');

  // Connect form
  const [vexaUrl, setVexaUrl] = useState('http://localhost:8056');
  const [adminToken, setAdminToken] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

  // Bot form
  const [meetingInput, setMeetingInput] = useState('');
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const [botName, setBotName] = useState('Mütercim Bot');
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState('');

  // Active bot
  const [meetingId, setMeetingId] = useState('');
  const [botStatus, setBotStatus] = useState<'joining' | 'active'>('joining');
  const [segments, setSegments] = useState<Segment[]>([]);

  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const pollInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  // Bağlantı durumunu kontrol et
  useEffect(() => {
    getMeetStatus()
      .then(data => setPhase(data.connected ? 'form' : 'connect'))
      .catch(() => setPhase('connect'));
  }, []);

  useEffect(() => {
    return () => { if (pollInterval.current) clearInterval(pollInterval.current); };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [segments]);

  // ── Connect ────────────────────────────────────────────────────────────────

  const handleConnect = async () => {
    if (!adminToken.trim()) {
      setConnectError('Admin token boş olamaz.');
      return;
    }
    setIsConnecting(true);
    setConnectError('');
    try {
      await connectMeet(vexaUrl.trim(), adminToken.trim());
      setPhase('form');
    } catch (e: any) {
      setConnectError(e.response?.data?.detail || 'Bağlantı kurulamadı. Vexa Docker servisi çalışıyor mu?');
    } finally {
      setIsConnecting(false);
    }
  };

  // ── Start bot ──────────────────────────────────────────────────────────────

  const extractMeetingId = (input: string): string => {
    const urlMatch = input.match(/meet\.google\.com\/([a-z]+-[a-z]+-[a-z]+)/i);
    if (urlMatch) return urlMatch[1];
    const codeMatch = input.match(/([a-z]{3}-[a-z]{4}-[a-z]{3})/i);
    if (codeMatch) return codeMatch[1];
    return input.trim().toLowerCase();
  };

  const startPolling = (id: string) => {
    pollInterval.current = setInterval(async () => {
      try {
        const data = await getMeetTranscript(id);
        // Başarılı yanıt = bot toplantıda (transkript boş olsa bile)
        setBotStatus('active');
        if (data.segments?.length > 0) {
          setSegments(data.segments);
        }
      } catch { /* sessizce geç */ }
    }, 5000);
  };

  const handleStart = async () => {
    const id = extractMeetingId(meetingInput);
    if (!id) { setStartError('Geçerli bir Meeting kodu veya link girin.'); return; }
    setStartError('');
    setIsStarting(true);
    try {
      await startMeetBot(id, language, botName);
      setMeetingId(id);
      setSegments([]);
      setBotStatus('joining');
      setPhase('active');
      startPolling(id);
    } catch (e: any) {
      setStartError(e.response?.data?.detail || 'Bot başlatılamadı.');
    } finally {
      setIsStarting(false);
    }
  };

  // ── Stop bot ───────────────────────────────────────────────────────────────

  const handleStop = async () => {
    setPhase('stopping');
    if (pollInterval.current) { clearInterval(pollInterval.current); pollInterval.current = null; }
    try {
      const data = await getMeetTranscript(meetingId);
      if (data.segments?.length > 0) setSegments(data.segments);
      await stopMeetBot(meetingId);
    } catch { /* devam et */ }

    const finalText = segments.length > 0
      ? segments.map(s => `${s.speaker}: ${s.text}`).join('\n\n')
      : '(Transkript boş — konuşma algılanamadı)';

    onTranscriptionComplete(finalText);
  };

  const fmtTime = (sec?: number) => {
    if (sec === undefined) return '';
    return `${Math.floor(sec / 60).toString().padStart(2, '0')}:${Math.floor(sec % 60).toString().padStart(2, '0')}`;
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl p-8 shadow-2xl border border-white/10">

        {/* Başlık */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-2xl font-bold text-white flex items-center">
              <Video className="mr-2 text-orange-400 w-6 h-6" />
              Google Meet Transkripsiyon
            </h3>
            <p className="text-white/50 text-sm mt-1">
              Bot toplantıya katılır ve konuşmaları metne döker
            </p>
          </div>
          {phase === 'active' && (
            <div className="text-sm font-medium px-4 py-2 bg-black/40 rounded-full border border-white/5">
              {botStatus === 'joining' ? (
                <span className="text-yellow-400 animate-pulse flex items-center">
                  <RefreshCw className="w-4 h-4 mr-1 animate-spin" /> Katılıyor...
                </span>
              ) : (
                <span className="text-green-400 flex items-center">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" /> Canlı
                </span>
              )}
            </div>
          )}
          {phase === 'stopping' && (
            <div className="text-sm px-4 py-2 bg-black/40 rounded-full border border-white/5 text-blue-400 flex items-center">
              <RefreshCw className="w-4 h-4 mr-1 animate-spin" /> Tamamlanıyor...
            </div>
          )}
        </div>

        {/* ── Yükleniyor ── */}
        {phase === 'checking' && (
          <div className="flex flex-col items-center py-12 text-white/40">
            <RefreshCw className="w-8 h-8 animate-spin mb-3" />
            <p>Bağlantı kontrol ediliyor...</p>
          </div>
        )}

        {/* ── Bağlantı Formu ── */}
        {phase === 'connect' && (
          <div className="space-y-5">
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 text-orange-200 text-sm">
              Vexa servisi henüz bağlı değil. Aşağıya admin token'ı girin — gerisini otomatik hallederiz.
            </div>

            <div>
              <label className="text-white/60 text-sm flex items-center gap-1.5 mb-2">
                <Link className="w-3.5 h-3.5" /> Vexa URL
              </label>
              <input
                type="text"
                value={vexaUrl}
                onChange={e => setVexaUrl(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-400/50 transition-colors"
              />
            </div>

            <div>
              <label className="text-white/60 text-sm flex items-center gap-1.5 mb-2">
                <KeyRound className="w-3.5 h-3.5" /> Admin Token
                <span className="text-white/30 text-xs">(vexa/.env → ADMIN_API_TOKEN)</span>
              </label>
              <input
                type="password"
                value={adminToken}
                onChange={e => setAdminToken(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleConnect()}
                placeholder="ashera-vexa-admin-secret-token-2026"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-400/50 transition-colors"
              />
            </div>

            {connectError && (
              <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {connectError}
              </div>
            )}

            <button
              onClick={handleConnect}
              disabled={!adminToken.trim() || isConnecting}
              className="w-full py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              {isConnecting ? (
                <><RefreshCw className="w-5 h-5 animate-spin" /> Bağlanıyor...</>
              ) : (
                <><CheckCircle className="w-5 h-5" /> Bağlan</>
              )}
            </button>
          </div>
        )}

        {/* ── Bot Başlatma Formu ── */}
        {phase === 'form' && (
          <div className="space-y-5">
            <div>
              <label className="text-white/60 text-sm block mb-2">Google Meet Kodu veya Linki</label>
              <input
                type="text"
                value={meetingInput}
                onChange={e => setMeetingInput(e.target.value)}
                placeholder="abc-defg-hij  veya  https://meet.google.com/abc-defg-hij"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-400/50 transition-colors"
              />
            </div>

            <div>
              <label className="text-white/60 text-sm block mb-2">Transkripsiyon Dili</label>
              <div className="flex gap-3">
                {(['tr', 'en'] as const).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setLanguage(lang)}
                    className={`flex-1 py-3 rounded-xl font-medium transition-all border ${
                      language === lang
                        ? 'bg-orange-500/20 border-orange-400/50 text-orange-300'
                        : 'bg-black/30 border-white/10 text-white/50 hover:border-white/20'
                    }`}
                  >
                    {lang === 'tr' ? 'Türkçe' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-white/60 text-sm block mb-2">Bot Adı</label>
              <input
                type="text"
                value={botName}
                onChange={e => setBotName(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-400/50 transition-colors"
              />
            </div>

            {startError && (
              <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {startError}
              </div>
            )}

            <button
              onClick={handleStart}
              disabled={!meetingInput.trim() || isStarting}
              className="w-full py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              {isStarting ? (
                <><RefreshCw className="w-5 h-5 animate-spin" /> Başlatılıyor...</>
              ) : (
                <><Play className="w-5 h-5" /> Botu Başlat</>
              )}
            </button>

            <p className="text-white/30 text-xs text-center">
              Bot toplantıya "{botName}" adıyla katılır. Host kabul etmesi gerekebilir.
            </p>

            <button
              onClick={() => setPhase('connect')}
              className="w-full text-white/30 hover:text-white/50 text-xs transition-colors"
            >
              Bağlantı ayarlarını değiştir
            </button>
          </div>
        )}

        {/* ── Aktif Transkript ── */}
        {(phase === 'active' || phase === 'stopping') && (
          <div className="space-y-4">
            <div className="bg-black/30 rounded-xl p-3 border border-white/5 flex items-center justify-between">
              <span className="text-white/50 text-sm">Toplantı</span>
              <span className="text-orange-300 font-mono text-sm">{meetingId}</span>
            </div>

            <div className="bg-black/40 rounded-xl border border-white/5 h-72 overflow-y-auto p-4 space-y-3">
              {segments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-white/30">
                  <RefreshCw className="w-8 h-8 animate-spin mb-3 opacity-50" />
                  <p className="text-sm">Bot toplantıya katılıyor...</p>
                  <p className="text-xs mt-1">Transkript 10–15 saniye içinde görünecek</p>
                </div>
              ) : (
                segments.map((seg, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="w-12 flex-shrink-0 text-right">
                      {seg.start !== undefined && (
                        <span className="text-white/30 text-xs font-mono">{fmtTime(seg.start)}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-orange-300 text-xs font-semibold">{seg.speaker}</span>
                      <p className="text-white/80 text-sm mt-0.5">{seg.text}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={transcriptEndRef} />
            </div>

            {phase === 'active' && (
              <button
                onClick={handleStop}
                className="w-full py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <StopCircle className="w-5 h-5" />
                Botu Durdur ve Transkripti Al
              </button>
            )}

            {phase === 'stopping' && (
              <div className="w-full py-4 bg-blue-900/30 text-blue-300 font-medium rounded-xl flex items-center justify-center gap-2">
                <CheckCircle className="w-5 h-5" /> Transkript hazırlanıyor...
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default MeetTranscription;
