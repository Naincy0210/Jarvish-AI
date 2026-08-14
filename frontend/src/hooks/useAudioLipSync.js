import { useEffect, useState } from "react";

export function useAudioLipSync(audioRef, source) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIsSpeaking(false);

    const audio = audioRef?.current;
    if (!audio) {
      return;
    }

    const handlePlay = () => setIsSpeaking(true);
    const handlePause = () => setIsSpeaking(false);
    const handleEnded = () => setIsSpeaking(false);
    const handleError = () => setIsSpeaking(false);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [audioRef, source]);

  return isSpeaking;
}
