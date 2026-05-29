from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import logging
import io
import json
import anyio
from app.services.transcription import transcribe_audio_bytes
from app.services.translation import get_translation_service
from pydub import AudioSegment

router = APIRouter()

# Setup basic logging
logging.basicConfig(level=logging.INFO)

@router.websocket("/ws/live-transcription")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logging.info("WebSocket connection established.")

    audio_buffer = bytearray()
    session_language = "tr"
    target_language = "en"
    translation_service = None

    try:
        lang_message = await websocket.receive_text()
        message_data = json.loads(lang_message)
        session_language = message_data.get("language", "tr")
        target_language = 'en' if session_language == 'tr' else 'tr'
        translation_service = get_translation_service()
        
        logging.info(f"Session language: {session_language}")
        
        MIN_CHUNKS_FOR_TRANSCRIPTION = 4 # 2 seconds
        chunk_count = 0

        while True:
            try:
                # Use websocket.receive() to handle both bytes and text
                message = await websocket.receive()
                
                if "bytes" in message:
                    data = message["bytes"]
                    audio_buffer.extend(data)
                    chunk_count += 1
                    
                    if chunk_count >= MIN_CHUNKS_FOR_TRANSCRIPTION:
                        await process_audio_buffer(websocket, audio_buffer, session_language, target_language, translation_service, is_partial=True)
                        # We don't reset here, we wait for commit or max time
                        if len(audio_buffer) > 1024 * 1024 * 5: # 5MB safety limit
                             audio_buffer = bytearray()
                             chunk_count = 0

                elif "text" in message:
                    try:
                        data = json.loads(message["text"])
                        if data.get("type") == "commit":
                            logging.info("Explicit commit received.")
                            await process_audio_buffer(websocket, audio_buffer, session_language, target_language, translation_service, is_partial=False)
                            audio_buffer = bytearray()
                            chunk_count = 0
                    except:
                        pass

            except WebSocketDisconnect:
                raise
            except Exception as e:
                logging.error(f"Error in WebSocket loop: {e}")
                break

    except WebSocketDisconnect:
        logging.info("WebSocket disconnected.")
    finally:
        if audio_buffer and translation_service:
            try:
                await process_audio_buffer(websocket, audio_buffer, session_language, target_language, translation_service, is_partial=False)
            except:
                pass
        try:
            await websocket.close()
        except:
            pass

async def process_audio_buffer(websocket, buffer, session_language, target_language, translation_service, is_partial=True):
    if not buffer or len(buffer) < 1024:
        return
        
    try:
        # Convert the growing WebM buffer to WAV
        audio_segment = await anyio.to_thread.run_sync(
            lambda: AudioSegment.from_file(io.BytesIO(buffer))
        )
        
        wav_buffer = io.BytesIO()
        await anyio.to_thread.run_sync(
            lambda: audio_segment.export(wav_buffer, format="wav")
        )
        wav_buffer.seek(0)
        
        # Transcribe (entire buffer for consistency)
        text, _ = await transcribe_audio_bytes(wav_buffer.read(), language=session_language)
        
        if text and text.strip():
            translated = await anyio.to_thread.run_sync(
                translation_service.translate, text, session_language, target_language
            )
            
            await websocket.send_json({
                "original": text.strip(),
                "translated": translated.strip(),
                "is_partial": is_partial
            })
    except Exception as e:
        logging.debug(f"Audio processing error: {e}")
