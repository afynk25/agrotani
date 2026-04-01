import { useState, useRef, useCallback } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  label?: string;
  className?: string;
}

const VoiceInput = ({ onTranscript, label = "Cakap untuk catat", className = "" }: VoiceInputProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (blob.size < 100) { toast.error("Rakaman terlalu pendek"); return; }

        setIsProcessing(true);
        try {
          const formData = new FormData();
          formData.append("audio", blob, "recording.webm");

          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/voice-to-text`,
            {
              method: "POST",
              headers: {
                apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
              },
              body: formData,
            }
          );

          if (!response.ok) throw new Error("Gagal transkripsi");
          const data = await response.json();
          if (data.text) {
            onTranscript(data.text);
            toast.success("Suara berjaya ditukar ke teks!");
          } else {
            toast.error("Tiada pertuturan dikesan");
          }
        } catch (err: any) {
          toast.error("Ralat transkripsi suara");
          console.error(err);
        } finally {
          setIsProcessing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.info("🎤 Rakaman dimulakan...");

      // Auto-stop after 30 seconds
      setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
        }
      }, 30000);
    } catch {
      toast.error("Sila benarkan akses mikrofon");
    }
  }, [onTranscript]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  return (
    <Button
      type="button"
      variant={isRecording ? "destructive" : "outline"}
      onClick={isRecording ? stopRecording : startRecording}
      disabled={isProcessing}
      className={`h-12 rounded-2xl gap-2 font-bold ${className}`}
    >
      {isProcessing ? (
        <><Loader2 className="w-4 h-4 animate-spin" /> Memproses...</>
      ) : isRecording ? (
        <><MicOff className="w-4 h-4" /> Berhenti Rakam</>
      ) : (
        <><Mic className="w-4 h-4" /> {label}</>
      )}
    </Button>
  );
};

export default VoiceInput;
