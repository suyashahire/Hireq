"""
Transcription Service - Local Speech-to-Text using faster-whisper (CTranslate2 INT8).

Runs 100% locally on CPU with VAD filtering and INT8 quantization for low footprint
and fast inference without external audio egress.
"""

import os
import logging
import asyncio
from typing import Optional

from app.config import settings

logger = logging.getLogger(__name__)

# Singleton instance for model caching
_transcription_service_instance: Optional["TranscriptionService"] = None


def get_transcription_service() -> "TranscriptionService":
    """Get singleton instance of TranscriptionService for model reuse."""
    global _transcription_service_instance
    if _transcription_service_instance is None:
        _transcription_service_instance = TranscriptionService()
    return _transcription_service_instance


class TranscriptionService:
    """Service for transcribing audio/video files to text using local faster-whisper."""
    
    def __init__(self):
        self.model = None
        self._initialized = False
        self._model_name = getattr(settings, "WHISPER_MODEL", "distil-small.en")
    
    async def _initialize(self):
        """Lazy initialization of local faster-whisper model (CPU INT8)."""
        if not self._initialized:
            def load_model():
                try:
                    from faster_whisper import WhisperModel
                    logger.info("Loading faster-whisper INT8 model: %s...", self._model_name)
                    model = WhisperModel(
                        self._model_name,
                        device="cpu",
                        compute_type="int8",
                    )
                    logger.info("faster-whisper model '%s' loaded successfully", self._model_name)
                    return model
                except Exception as e:
                    logger.warning("Could not load faster-whisper model '%s': %s", self._model_name, e)
                    return None
            
            self.model = await asyncio.get_running_loop().run_in_executor(None, load_model)
            self._initialized = True
    
    async def transcribe(self, file_path: str) -> str:
        """
        Transcribe an audio/video file to text using local faster-whisper.
        
        Args:
            file_path: Path to the audio/video file
            
        Returns:
            Transcribed text
        """
        await self._initialize()
        
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Audio file not found: {file_path}")
        
        if self.model:
            try:
                return await self._transcribe_with_local_whisper(file_path)
            except Exception as e:
                logger.error("Local faster-whisper transcription failed: %s", e)
                raise
        else:
            raise RuntimeError("Whisper model not loaded. Please ensure 'faster-whisper' is installed.")
    
    async def _transcribe_with_local_whisper(self, file_path: str) -> str:
        """Transcribe using local CTranslate2 INT8 Whisper model with VAD filtering."""
        def transcribe():
            segments, _info = self.model.transcribe(
                file_path,
                language="en",
                vad_filter=True,
                beam_size=1,
            )
            return " ".join(
                seg.text.strip() for seg in segments if getattr(seg, "text", None) and seg.text.strip()
            ).strip()
        
        return await asyncio.get_running_loop().run_in_executor(None, transcribe)
    
    async def get_audio_duration(self, file_path: str) -> Optional[float]:
        """Get the duration of an audio file in seconds."""
        try:
            def get_duration():
                try:
                    from mutagen import File as MutagenFile
                    audio = MutagenFile(file_path)
                    if audio is not None and getattr(audio, "info", None) is not None:
                        return audio.info.length
                except ImportError:
                    pass
                
                # Fallback using PyAV (installed with faster-whisper)
                try:
                    import av
                    with av.open(file_path) as container:
                        if container.duration is not None:
                            return float(container.duration) / 1_000_000.0
                except Exception:
                    pass
                
                return None
            
            return await asyncio.get_running_loop().run_in_executor(None, get_duration)
        except Exception:
            return None

