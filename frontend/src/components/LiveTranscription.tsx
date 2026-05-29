import { useState, useRef, useEffect } from 'react';
import { Mic, StopCircle, RefreshCw } from 'lucide-react';

// Define the WebSocket server URL
const WS_URL = "ws://localhost:8000/ws/live-transcription";

interface LiveTranscriptionProps {
    onTranscriptionComplete: (text: string) => void;
}

const LiveTranscription: React.FC<LiveTranscriptionProps> = ({ onTranscriptionComplete: _onTranscriptionComplete }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [history, setHistory] = useState<{ original: string, translated: string }[]>([]);
    const [currentOriginal, setCurrentOriginal] = useState("");
    const [currentTranslated, setCurrentTranslated] = useState("");
    const [status, setStatus] = useState("idle");
    const [transcriptionLanguage, setTranscriptionLanguage] = useState<'tr' | 'en' | null>(null);

    const socket = useRef<WebSocket | null>(null);
    const mediaRecorder = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rotationTimer = useRef<any>(null);

    useEffect(() => {
        return () => {
            stopRecording();
        };
    }, []);

    const startRecording = async () => {
        if (isRecording || !transcriptionLanguage) return;

        console.log("Starting recording session for:", transcriptionLanguage);
        setHistory([]);
        setCurrentOriginal("");
        setCurrentTranslated("");
        setIsRecording(false);
        setStatus("connecting");

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            streamRef.current = stream;
            console.log("Microphone access granted.");

            socket.current = new WebSocket(WS_URL);

            socket.current.onopen = () => {
                console.log("WebSocket connection opened.");
                socket.current?.send(JSON.stringify({ language: transcriptionLanguage }));

                setStatus("connected");
                setIsRecording(true);

                const options = { mimeType: 'audio/webm;codecs=opus' };
                const recorder = MediaRecorder.isTypeSupported(options.mimeType)
                    ? new MediaRecorder(stream, options)
                    : new MediaRecorder(stream);

                mediaRecorder.current = recorder;

                recorder.ondataavailable = (event) => {
                    if (event.data.size > 0 && socket.current?.readyState === WebSocket.OPEN) {
                        socket.current.send(event.data);
                    }
                };

                recorder.onstart = () => {
                    console.log("MediaRecorder started.");
                    setStatus("recording");

                    if (rotationTimer.current) clearInterval(rotationTimer.current);
                    rotationTimer.current = setInterval(() => {
                        console.log("Rotating MediaRecorder...");
                        if (socket.current?.readyState === WebSocket.OPEN) {
                            socket.current.send(JSON.stringify({ type: "commit" }));
                        }
                        if (mediaRecorder.current && mediaRecorder.current.state === "recording") {
                            mediaRecorder.current.stop();
                            mediaRecorder.current.start(500);
                        }
                    }, 8000);
                };

                recorder.start(500);
            };

            socket.current.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    console.log("Message received:", data);
                    const original = data.original;
                    const translated = data.translated;

                    if (data.is_partial) {
                        setCurrentOriginal(original);
                        setCurrentTranslated(translated);
                    } else {
                        setHistory(prev => [...prev, { original, translated }]);
                        setCurrentOriginal("");
                        setCurrentTranslated("");
                    }
                } catch (e) {
                    console.error("Failed to parse WebSocket message:", e);
                }
            };

            socket.current.onclose = (event) => {
                console.log("WebSocket closed:", event.code, event.reason);
                if (isRecording) {
                    setStatus("disconnected");
                    stopRecording();
                }
            };

            socket.current.onerror = (error) => {
                console.error("WebSocket Error:", error);
                setStatus("error");
                stopRecording();
            };

        } catch (error) {
            console.error("Failed to start recording:", error);
            setStatus("idle");
            alert("Mikrofon erişimi reddedildi veya bir hata oluştu.");
        }
    };

    const stopRecording = () => {
        console.log("Stopping recording...");
        if (rotationTimer.current) {
            clearInterval(rotationTimer.current);
            rotationTimer.current = null;
        }

        if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
            try { mediaRecorder.current.stop(); } catch (e) { }
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                try { track.stop(); } catch (e) { }
            });
            streamRef.current = null;
        }

        if (socket.current) {
            try { socket.current.close(); } catch (e) { }
            socket.current = null;
        }

        setIsRecording(false);
        setStatus("idle");
    };

    const resetSession = () => {
        setHistory([]);
        setCurrentOriginal("");
        setCurrentTranslated("");
        setTranscriptionLanguage(null);
        setStatus("idle");
    };

    const getStatusIndicator = () => {
        switch (status) {
            case 'connecting': return <span className="text-yellow-400 animate-pulse flex items-center"><RefreshCw className="w-4 h-4 mr-1 animate-spin" /> Bağlanıyor...</span>;
            case 'recording': return <span className="text-red-500 flex items-center animate-pulse"><div className="w-2 h-2 bg-red-500 rounded-full mr-2" /> Canlı</span>;
            case 'connected': return <span className="text-green-400 flex items-center">Hazır</span>;
            case 'error': return <span className="text-red-600">Hata</span>;
            default: return <span className="text-white/40">Beklemede</span>;
        }
    }

    return (
        <div className="w-full max-w-5xl mx-auto p-4 flex flex-col items-center">
            <div className="w-full bg-slate-900/80 backdrop-blur-md rounded-2xl p-8 shadow-2xl border border-white/10">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-2xl font-bold text-white flex items-center">
                            <Mic className={`mr-2 ${isRecording ? 'text-red-500' : 'text-blue-500'}`} />
                            Sesli Çeviri
                        </h3>
                        <p className="text-white/50 text-sm mt-1">Anlık olarak mikrofonunuzdan çeviri yapın</p>
                    </div>
                    <div className="text-sm font-medium px-4 py-2 bg-black/40 rounded-full border border-white/5">
                        {getStatusIndicator()}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
                    {/* Original Text */}
                    <div className="flex flex-col">
                        <label className="text-white/40 text-xs uppercase tracking-wider mb-2 px-2">
                            {transcriptionLanguage === 'tr' ? 'Türkçe (Orijinal)' : 'English (Original)'}
                        </label>
                        <div className="flex-1 bg-black/40 rounded-xl p-5 overflow-y-auto text-white/90 border border-white/5 scrollbar-thin">
                            {history.map((item, i) => (
                                <p key={i} className="mb-2 opacity-60">{item.original}</p>
                            ))}
                            <p className="font-medium text-blue-400">{currentOriginal}</p>
                            {!history.length && !currentOriginal && <span className="text-white/20 italic">Konuşmanız burada metne dökülecek...</span>}
                        </div>
                    </div>

                    {/* Translated Text */}
                    <div className="flex flex-col">
                        <label className="text-white/40 text-xs uppercase tracking-wider mb-2 px-2">
                            {transcriptionLanguage === 'tr' ? 'English (Translation)' : 'Türkçe (Çeviri)'}
                        </label>
                        <div className="flex-1 bg-blue-900/20 rounded-xl p-5 overflow-y-auto text-blue-100/90 border border-blue-500/20 scrollbar-thin">
                            {history.map((item, i) => (
                                <p key={i} className="mb-2 opacity-60">{item.translated}</p>
                            ))}
                            <p className="font-medium text-blue-300">{currentTranslated}</p>
                            {!history.length && !currentTranslated && <span className="text-blue-200/20 italic">Çeviri burada görüntülenecek...</span>}
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-8">
                {!isRecording && !transcriptionLanguage ? (
                    <div className="flex flex-col items-center">
                        <p className="text-white/60 mb-6 font-medium">Bize hangi dilde hitap edeceksiniz?</p>
                        <div className="flex gap-6">
                            <button
                                onClick={() => setTranscriptionLanguage('tr')}
                                className="group relative bg-gradient-to-br from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white font-bold py-4 px-10 rounded-2xl transition-all shadow-lg hover:shadow-blue-500/20 flex flex-col items-center"
                            >
                                <span className="text-lg">Türkçe</span>
                                <span className="text-xs font-normal opacity-70">Konuşmacı</span>
                            </button>
                            <button
                                onClick={() => setTranscriptionLanguage('en')}
                                className="group relative bg-gradient-to-br from-purple-600 to-purple-800 hover:from-purple-500 hover:to-purple-700 text-white font-bold py-4 px-10 rounded-2xl transition-all shadow-lg hover:shadow-purple-500/20 flex flex-col items-center"
                            >
                                <span className="text-lg">English</span>
                                <span className="text-xs font-normal opacity-70">Speaker</span>
                            </button>
                        </div>
                    </div>
                ) : !isRecording && transcriptionLanguage ? (
                    <div className="flex gap-4">
                        <button
                            onClick={startRecording}
                            disabled={status === 'connecting'}
                            className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-10 rounded-2xl flex items-center transition-all shadow-lg hover:shadow-green-500/20 disabled:opacity-50"
                        >
                            <Mic className="mr-3 w-6 h-6" />
                            Çeviriye Başla
                        </button>
                        <button
                            onClick={resetSession}
                            className="bg-white/10 hover:bg-white/20 text-white/80 font-bold py-4 px-6 rounded-2xl transition-all"
                        >
                            Değiştir
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={stopRecording}
                        className="bg-red-600 hover:bg-red-500 text-white font-bold py-4 px-10 rounded-2xl flex items-center transition-all shadow-lg hover:shadow-red-500/20 animate-pulse"
                    >
                        <StopCircle className="mr-3 w-6 h-6" />
                        Kaydı Durdur
                    </button>
                )}
            </div>
        </div>
    );
};

export default LiveTranscription;
