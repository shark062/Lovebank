import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { getCurrentUser } from "@/lib/api";
import { useCoupleDisplayName } from "@/hooks/use-appearance";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STICKERS, getSticker, type CustomSticker } from "@/lib/stickers";
import { isGifSearchEnabled, searchGifs, type GifResult } from "@/lib/gif-search";
import { Emoji, EmojiText } from "@/lib/emoji";
import EmojiPicker from "@/components/emoji-picker";

type CoupleMember = { id: string; name: string; username: string; profilePhoto?: string | null };
type Couple = {
  id: string;
  code: string;
  createdBy: string;
  members: CoupleMember[];
};
type MessageType = "text" | "image" | "audio" | "sticker";
type MessageStatus = "sent" | "delivered" | "read";
type MessageReaction = { userId: string; emoji: string };
type ChatMessage = {
  id: string;
  coupleId: string;
  senderId: string;
  content: string;
  messageType: MessageType;
  mediaData: string | null;
  mediaMime: string | null;
  status: MessageStatus;
  replyToId: string | null;
  reactions: MessageReaction[] | null;
  durationSeconds: number | null;
  createdAt: string | null;
  senderName: string;
  senderUsername: string;
};
type TypingUser = { id: string; name: string };

type SendPayload = {
  messageType: MessageType;
  content: string;
  mediaData?: string | null;
  mediaMime?: string | null;
  replyToId?: string | null;
  durationSeconds?: number | null;
};

const REACTION_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "🥰"];

async function fetchCouple(): Promise<Couple | null> {
  const res = await apiRequest("GET", "/api/couples/me");
  return res.json();
}

async function createCouple(): Promise<Couple> {
  const res = await apiRequest("POST", "/api/couples/create", {});
  return res.json();
}

async function joinCouple(code: string): Promise<Couple> {
  const res = await apiRequest("POST", "/api/couples/join", { code });
  return res.json();
}

async function fetchMessages(coupleId: string): Promise<ChatMessage[]> {
  const res = await apiRequest("GET", `/api/couples/${coupleId}/messages`);
  return res.json();
}

async function fetchTyping(coupleId: string): Promise<TypingUser[]> {
  const res = await apiRequest("GET", `/api/couples/${coupleId}/typing`);
  return res.json();
}

async function fetchCustomStickers(coupleId: string): Promise<CustomSticker[]> {
  const res = await apiRequest("GET", `/api/couples/${coupleId}/stickers`);
  return res.json();
}

// Comprime uma figurinha importada para no máximo 512x512, preservando
// a transparência (PNG) quando a origem é PNG/WebP.
function compressSticker(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Não foi possível processar a figurinha."));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const keepTransparency = file.type === "image/png" || file.type === "image/webp";
      const outMime = keepTransparency ? "image/png" : "image/jpeg";
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Não foi possível processar a figurinha."));
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result ?? "");
            const base64 = dataUrl.split(",")[1] ?? "";
            if (!base64) return reject(new Error("Não foi possível processar a figurinha."));
            resolve({ base64, mime: outMime });
          };
          reader.onerror = () => reject(new Error("Não foi possível ler a figurinha."));
          reader.readAsDataURL(blob);
        },
        outMime,
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir essa imagem. Tente outro arquivo."));
    };
    img.src = url;
  });
}

// Limites reais (base64): figurinha/GIF ~2 MB, foto ~5 MB após compressão,
// áudio sem limite de tempo — até 50 MB em base64 (~37 MB de áudio Opus,
// o equivalente a horas de gravação). O express.json está em 50mb.
const MAX_MEDIA_BASE64_CHARS = 2_800_000;
const MAX_IMAGE_BASE64_CHARS = 6_700_000;
const MAX_AUDIO_BASE64_CHARS = 50_000_000;

// Comprime/redimensiona a foto no cliente: no máximo 800px, JPEG ~80%.
function compressImage(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Não foi possível processar a foto."));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Não foi possível processar a foto."));
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result ?? "");
            const base64 = dataUrl.split(",")[1] ?? "";
            if (!base64) return reject(new Error("Não foi possível processar a foto."));
            resolve({ base64, mime: "image/jpeg" });
          };
          reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
          reader.readAsDataURL(blob);
        },
        "image/jpeg",
        0.8,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir essa foto. Tente outra imagem."));
    };
    img.src = url;
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      resolve(dataUrl.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Não foi possível processar o áudio."));
    reader.readAsDataURL(blob);
  });
}

function formatClock(dateInput: string | null): string {
  if (!dateInput) return "";
  return new Date(dateInput).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function dayKey(dateInput: string | null): string {
  if (!dateInput) return "sem-data";
  return new Date(dateInput).toDateString();
}

function dayLabel(dateInput: string | null): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Hoje";
  if (date.toDateString() === yesterday.toDateString()) return "Ontem";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Prévia curta de uma mensagem, usada na citação de resposta. */
function messagePreview(msg: ChatMessage): React.ReactNode {
  if (msg.messageType === "image") return <EmojiText text="📷 Foto" size={12} />;
  if (msg.messageType === "audio") return <EmojiText text="🎤 Áudio" size={12} />;
  if (msg.messageType === "sticker")
    return msg.content === "custom" ? "Figurinha" : <Emoji emoji={msg.content} size={16} />;
  return <EmojiText text={msg.content} size={12} />;
}

export default function CoupleChat() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser();
  const coupleDisplayName = useCoupleDisplayName();
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isImportingSticker, setIsImportingSticker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [gifQuery, setGifQuery] = useState("");
  const [gifResults, setGifResults] = useState<GifResult[]>([]);
  const [gifSearching, setGifSearching] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [reactionFor, setReactionFor] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stickerInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecondsRef = useRef(0);
  const lastTypingAtRef = useRef(0);
  const lastReadSignatureRef = useRef("");

  const { data: couple, isLoading } = useQuery({
    queryKey: ["/api/couples/me"],
    queryFn: fetchCouple,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["/api/couples", couple?.id, "messages"],
    queryFn: () => fetchMessages(couple!.id),
    enabled: !!couple?.id,
    // Polling simples (sem WebSocket) para manter o deploy gratuito simples
    refetchInterval: 3000,
  });

  const { data: typingUsers = [] } = useQuery({
    queryKey: ["/api/couples", couple?.id, "typing"],
    queryFn: () => fetchTyping(couple!.id),
    enabled: !!couple?.id,
    refetchInterval: 3000,
  });

  const { data: customStickers = [] } = useQuery({
    queryKey: ["/api/couples", couple?.id, "stickers"],
    queryFn: () => fetchCustomStickers(couple!.id),
    enabled: !!couple?.id,
    refetchInterval: 10000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Marca as mensagens do parceiro como lidas enquanto o chat está aberto.
  useEffect(() => {
    if (!couple || !currentUser) return;
    const unread = messages.filter((m) => m.senderId !== currentUser.id && m.status !== "read");
    if (unread.length === 0) return;
    const signature = unread.map((m) => m.id).join(",");
    if (signature === lastReadSignatureRef.current) return;
    lastReadSignatureRef.current = signature;
    apiRequest("POST", `/api/couples/${couple.id}/messages/read`, {}).catch(() => {});
  }, [messages, couple, currentUser]);

  // Libera o microfone se sair da tela no meio de uma gravação
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const createMutation = useMutation({
    mutationFn: createCouple,
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/couples/me"], data);
      toast({ title: "Casal criado", description: "Compartilhe o código com seu parceiro(a)." });
    },
    onError: (error: Error) => {
      toast({ title: "Erro", description: error.message || "Não foi possível criar o casal.", variant: "destructive" });
    },
  });

  const joinMutation = useMutation({
    mutationFn: joinCouple,
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/couples/me"], data);
      toast({ title: "Você entrou no casal", description: "Agora vocês podem conversar por aqui." });
    },
    onError: (error: Error) => {
      toast({ title: "Erro", description: error.message || "Não foi possível entrar com esse código.", variant: "destructive" });
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (payload: SendPayload) => {
      const res = await apiRequest("POST", `/api/couples/${couple!.id}/messages`, payload);
      return res.json();
    },
    onSuccess: (_data, payload) => {
      if (payload.messageType === "text") setMessage("");
      setShowPicker(false);
      setReplyTo(null);
      setReactionFor(null);
      queryClient.invalidateQueries({ queryKey: ["/api/couples", couple?.id, "messages"] });
    },
    onError: (error: Error) => {
      toast({ title: "Erro", description: error.message || "Não foi possível enviar a mensagem.", variant: "destructive" });
    },
  });

  const reactMutation = useMutation({
    mutationFn: async ({ messageId, emoji }: { messageId: string; emoji: string }) => {
      const res = await apiRequest("POST", `/api/couples/${couple!.id}/messages/${messageId}/reactions`, { emoji });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/couples", couple?.id, "messages"] });
    },
    onError: (error: Error) => {
      toast({ title: "Erro", description: error.message || "Não foi possível reagir.", variant: "destructive" });
    },
  });

  const handleSendText = () => {
    const content = message.trim();
    if (!content || !couple) return;
    sendMutation.mutate({ messageType: "text", content, replyToId: replyTo?.id ?? null });
  };

  const handleSendSticker = (code: string) => {
    if (!couple) return;
    sendMutation.mutate({ messageType: "sticker", content: code, replyToId: replyTo?.id ?? null });
  };

  const handleSendCustomSticker = (sticker: CustomSticker) => {
    if (!couple) return;
    sendMutation.mutate({
      messageType: "sticker",
      content: "custom",
      mediaData: sticker.imageData,
      mediaMime: sticker.mime,
      replyToId: replyTo?.id ?? null,
    });
  };

  // Importar figurinha própria: o usuário traz o arquivo dele (ex.: salvo/
  // exportado de outro app). Não copiamos pacotes proprietários.
  const handleStickerFilePicked = async (file: File | undefined) => {
    if (!file || !couple) return;
    if (!["image/png", "image/webp", "image/jpeg"].includes(file.type)) {
      toast({ title: "Arquivo inválido", description: "Envie uma figurinha em PNG, WebP ou JPG.", variant: "destructive" });
      return;
    }
    setIsImportingSticker(true);
    try {
      const { base64, mime } = await compressSticker(file);
      if (base64.length > MAX_MEDIA_BASE64_CHARS) {
        toast({ title: "Figurinha muito grande", description: "A figurinha deve ter no máximo ~2 MB.", variant: "destructive" });
        return;
      }
      const res = await apiRequest("POST", `/api/couples/${couple.id}/stickers`, {
        imageData: base64,
        mime,
        name: file.name.replace(/\.[^.]+$/, "").slice(0, 50) || "Figurinha",
      });
      const saved = await res.json();
      queryClient.setQueryData(
        ["/api/couples", couple.id, "stickers"],
        [...customStickers, saved],
      );
      toast({ title: "Figurinha adicionada", description: "Agora ela aparece no picker dos dois." });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Não foi possível importar a figurinha.",
        variant: "destructive",
      });
    } finally {
      setIsImportingSticker(false);
      if (stickerInputRef.current) stickerInputRef.current.value = "";
    }
  };

  const handleGifSearch = async () => {
    if (!gifQuery.trim()) return;
    setGifSearching(true);
    try {
      setGifResults(await searchGifs(gifQuery));
    } finally {
      setGifSearching(false);
    }
  };

  const handleSendGif = async (gif: GifResult) => {
    if (!couple || !gif.url) return;
    try {
      const res = await fetch(gif.url);
      if (!res.ok) throw new Error("download");
      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) throw new Error("tipo");
      const base64 = await blobToBase64(blob);
      if (base64.length > MAX_IMAGE_BASE64_CHARS) {
        toast({ title: "GIF muito grande", description: "Esse GIF passa do limite de ~5 MB.", variant: "destructive" });
        return;
      }
      sendMutation.mutate({ messageType: "image", content: gif.title || "", mediaData: base64, mediaMime: blob.type, replyToId: replyTo?.id ?? null });
    } catch {
      toast({ title: "Erro", description: "Não foi possível enviar esse GIF. Tente outro.", variant: "destructive" });
    }
  };

  const handlePhotoPicked = async (file: File | undefined) => {
    if (!file || !couple) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Arquivo inválido", description: "Escolha uma foto (imagem).", variant: "destructive" });
      return;
    }
    setIsUploadingPhoto(true);
    try {
      const { base64, mime } = await compressImage(file);
      if (base64.length > MAX_IMAGE_BASE64_CHARS) {
        toast({ title: "Foto muito grande", description: "A foto deve ter no máximo ~5 MB após a compressão.", variant: "destructive" });
        return;
      }
      sendMutation.mutate({ messageType: "image", content: "", mediaData: base64, mediaMime: mime, replyToId: replyTo?.id ?? null });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Não foi possível enviar a foto.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Avisa o parceiro que está digitando (no máximo 1 aviso a cada 2 s).
  const notifyTyping = () => {
    if (!couple) return;
    const now = Date.now();
    if (now - lastTypingAtRef.current < 2000) return;
    lastTypingAtRef.current = now;
    apiRequest("POST", `/api/couples/${couple.id}/typing`, {}).catch(() => {});
  };

  const stopRecording = (send: boolean) => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    recorder.onstop = async () => {
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
      setIsRecording(false);
      const seconds = recordingSecondsRef.current;
      setRecordingSeconds(0);
      recordingSecondsRef.current = 0;
      if (!send) {
        audioChunksRef.current = [];
        return;
      }
      try {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        audioChunksRef.current = [];
        if (blob.size === 0) {
          toast({ title: "Áudio vazio", description: "A gravação não captou som. Tente de novo.", variant: "destructive" });
          return;
        }
        const base64 = await blobToBase64(blob);
        // Sem limite de tempo: o teto é só o tamanho (50 MB em base64).
        if (base64.length > MAX_AUDIO_BASE64_CHARS) {
          toast({ title: "Áudio muito grande", description: "A mensagem de voz deve ter no máximo ~50 MB.", variant: "destructive" });
          return;
        }
        sendMutation.mutate({
          messageType: "audio",
          content: "",
          mediaData: base64,
          mediaMime: blob.type || "audio/webm",
          durationSeconds: seconds,
        });
      } catch {
        toast({ title: "Erro", description: "Não foi possível enviar a mensagem de voz.", variant: "destructive" });
      }
    };
    if (recorder.state !== "inactive") recorder.stop();
  };

  const startRecording = async () => {
    if (isRecording || !couple) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      toast({
        title: "Gravação não suportada",
        description: "Seu navegador/aparelho não permite gravar áudio aqui. Tente outro navegador.",
        variant: "destructive",
      });
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      toast({
        title: "Gravação não suportada",
        description: "Seu navegador não suporta gravação de voz.",
        variant: "destructive",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingSecondsRef.current = 0;
      // Sem limite de tempo: grava até o usuário parar.
      recordingTimerRef.current = setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
    } catch (error) {
      const err = error as DOMException;
      if (err?.name === "NotAllowedError" || err?.name === "SecurityError") {
        toast({
          title: "Microfone bloqueado",
          description: "Permita o acesso ao microfone nas configurações do navegador/aparelho para gravar a voz.",
          variant: "destructive",
        });
      } else if (err?.name === "NotFoundError") {
        toast({
          title: "Microfone não encontrado",
          description: "Nenhum microfone foi encontrado neste aparelho.",
          variant: "destructive",
        });
      } else {
        toast({ title: "Erro", description: "Não foi possível iniciar a gravação de voz.", variant: "destructive" });
      }
    }
  };

  const copyCode = async () => {
    if (!couple) return;
    try {
      await navigator.clipboard.writeText(couple.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Código do casal", description: couple.code });
    }
  };

  const renderMessageContent = (msg: ChatMessage) => {
    const quoted = msg.replyToId ? messages.find((m) => m.id === msg.replyToId) : null;
    const quote = quoted ? (
      <div className="mb-1.5 rounded-lg bg-black/10 dark:bg-white/10 border-l-2 border-white/50 px-2 py-1">
        <p className="text-[11px] font-semibold leading-tight">
          {quoted.senderId === currentUser?.id ? "Você" : quoted.senderName}
        </p>
        <p className="text-xs leading-tight opacity-80 truncate">{messagePreview(quoted)}</p>
      </div>
    ) : null;
    if (msg.messageType === "image" && msg.mediaData && msg.mediaMime) {
      return (
        <div>
          {quote}
          <img
            src={`data:${msg.mediaMime};base64,${msg.mediaData}`}
            alt={msg.content || "Foto enviada no chat"}
            className="max-w-full rounded-xl"
            loading="lazy"
          />
          {msg.content && <p className="text-sm mt-1 whitespace-pre-wrap break-words">{msg.content}</p>}
        </div>
      );
    }
    if (msg.messageType === "audio" && msg.mediaData && msg.mediaMime) {
      return (
        <div>
          {quote}
          <audio
            controls
            preload="metadata"
            src={`data:${msg.mediaMime};base64,${msg.mediaData}`}
            className="max-w-full"
          />
          {msg.durationSeconds != null && (
            <p className="text-[11px] mt-0.5 opacity-80 flex items-center gap-1">
              <Emoji emoji="🎤" size={12} /> {formatDuration(msg.durationSeconds)}
            </p>
          )}
        </div>
      );
    }
    if (msg.messageType === "sticker") {
      // Figurinha importada pelo casal (imagem em base64 na mensagem)
      if (msg.content === "custom" && msg.mediaData && msg.mediaMime) {
        return (
          <img
            src={`data:${msg.mediaMime};base64,${msg.mediaData}`}
            alt="Figurinha enviada no chat"
            className="w-28 h-28 object-contain"
            loading="lazy"
          />
        );
      }
      const sticker = getSticker(msg.content);
      const animClass = sticker
        ? sticker.animation === "pulse"
          ? "sticker-pulse"
          : sticker.animation === "bounce"
            ? "sticker-bounce"
            : sticker.animation === "wiggle"
              ? "sticker-wiggle"
              : "sticker-spin"
        : "";
      return (
        <span className={`inline-block leading-none ${animClass}`} role="img" aria-label={sticker?.label ?? "Sticker"}>
          <Emoji emoji={msg.content} size={64} label={sticker?.label ?? "Sticker"} />
        </span>
      );
    }
    return (
      <div>
        {quote}
        <EmojiText text={msg.content} className="text-sm whitespace-pre-wrap break-words" />
      </div>
    );
  };

  const renderStatusChecks = (msg: ChatMessage) => {
    if (msg.senderId !== currentUser?.id) return null;
    if (msg.status === "read") return <span className="text-[#53bdeb]">✓✓</span>;
    if (msg.status === "delivered") return <span>✓✓</span>;
    return <span>✓</span>;
  };

  const renderReactions = (msg: ChatMessage) => {
    const reactions = Array.isArray(msg.reactions) ? msg.reactions : [];
    if (reactions.length === 0) return null;
    const grouped = new Map<string, { count: number; mine: boolean }>();
    for (const r of reactions) {
      const entry = grouped.get(r.emoji) ?? { count: 0, mine: false };
      entry.count += 1;
      if (r.userId === currentUser?.id) entry.mine = true;
      grouped.set(r.emoji, entry);
    }
    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {Array.from(grouped.entries()).map(([emoji, info]) => (
          <button
            key={emoji}
            type="button"
            onClick={() => reactMutation.mutate({ messageId: msg.id, emoji })}
            className={`text-xs px-1.5 py-0.5 rounded-full border ${
              info.mine ? "bg-white/25 border-white/40" : "bg-black/10 dark:bg-white/10 border-transparent"
            }`}
            title={info.mine ? "Toque para remover sua reação" : "Reagir com este emoji"}
          >
            <span className="inline-flex items-center gap-0.5">
              <Emoji emoji={emoji} size={14} /> {info.count > 1 ? info.count : ""}
            </span>
          </button>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card className="mb-6">
        <CardContent className="p-6 text-center text-muted-foreground">Carregando chat...</CardContent>
      </Card>
    );
  }

  // Sem casal ainda: criar ou entrar com código
  if (!couple) {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <i className="fas fa-comments text-primary mr-2"></i>
            Chat do Casal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Conecte as duas contas do casal para conversar aqui dentro do app. Só vocês dois veem as mensagens.
          </p>
          <div>
            <p className="text-sm font-medium mb-2">Criar um casal</p>
            <Button
              className="w-full"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Criando..." : "Criar casal e gerar código"}
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 border-t" />
            <span className="text-xs text-muted-foreground">ou entre com um código</span>
            <div className="flex-1 border-t" />
          </div>
          <div className="flex gap-2">
            <Input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              placeholder="Código de 6 letras"
              maxLength={6}
              data-testid="input-couple-code"
            />
            <Button
              onClick={() => joinMutation.mutate(joinCode.trim())}
              disabled={joinCode.trim().length !== 6 || joinMutation.isPending}
              data-testid="button-join-couple"
            >
              Entrar
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const otherMember = couple.members.find((m) => m.id !== currentUser?.id);
  const isTyping = typingUsers.length > 0;

  // Lista de mensagens com separadores de data (Hoje / Ontem / data).
  const messageItems: Array<{ key: string; kind: "separator"; label: string } | { key: string; kind: "message"; msg: ChatMessage }> = [];
  let lastDay = "";
  for (const msg of messages) {
    const day = dayKey(msg.createdAt);
    if (day !== lastDay) {
      lastDay = day;
      messageItems.push({ key: `sep-${day}`, kind: "separator", label: dayLabel(msg.createdAt) });
    }
    messageItems.push({ key: msg.id, kind: "message", msg });
  }

  return (
    <Card className="mb-6 overflow-hidden">
      {/* Header estilo WhatsApp: avatar, nome e status */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-primary/5">
        {otherMember?.profilePhoto ? (
          <img src={otherMember.profilePhoto} alt={otherMember.name} className="w-10 h-10 rounded-full object-cover shrink-0" data-testid="chat-partner-photo" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0">
            {(otherMember?.name ?? coupleDisplayName).trim().charAt(0).toUpperCase() || (
              <Emoji emoji="💕" size={20} />
            )}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="font-semibold leading-tight truncate">{otherMember?.name ?? coupleDisplayName}</p>
          <p className="text-xs text-muted-foreground leading-tight truncate">
            {isTyping ? (
              "digitando..."
            ) : otherMember ? (
              <EmojiText text="💕 Chat do casal" size={12} />
            ) : (
              "Aguardando seu parceiro(a) entrar com o código."
            )}
          </p>
        </div>
        <button
          onClick={copyCode}
          className="text-xs font-medium text-primary hover:underline shrink-0"
          data-testid="button-copy-couple-code"
          title="Clique para copiar o código"
        >
          {couple.code} {copied ? "(copiado!)" : "(copiar)"}
        </button>
      </div>

      <CardContent className="p-3 sm:p-4">
        <div className="space-y-1.5 max-h-96 overflow-y-auto mb-4 pr-1">
          {messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <i className="fas fa-heart text-3xl mb-3 text-primary"></i>
              <p className="font-medium">
                <EmojiText text="Comecem a conversa 💕" />
              </p>
              <p className="text-sm">Texto, foto, voz ou sticker — combinem um gasto ou só digam oi.</p>
            </div>
          ) : (
            messageItems.map((item) => {
              if (item.kind === "separator") {
                return (
                  <div key={item.key} className="flex justify-center py-2">
                    <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-muted text-muted-foreground">
                      {item.label}
                    </span>
                  </div>
                );
              }
              const msg = item.msg;
              const isMine = msg.senderId === currentUser?.id;
              const isSticker = msg.messageType === "sticker";
              const myReaction = (Array.isArray(msg.reactions) ? msg.reactions : []).find(
                (r) => r.userId === currentUser?.id,
              );
              return (
                <div key={msg.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                  <div className={`flex ${isMine ? "justify-end" : "justify-start"} w-full`}>
                    <div
                      className={
                        isSticker
                          ? "max-w-[80%] px-1 py-1"
                          : `max-w-[80%] px-3 py-2 shadow-sm ${
                              isMine
                                ? "bg-primary text-primary-foreground rounded-2xl rounded-br-md"
                                : "bg-muted rounded-2xl rounded-bl-md"
                            }`
                      }
                    >
                      {!isMine && !isSticker && (
                        <p className="text-xs font-semibold mb-0.5">{msg.senderName}</p>
                      )}
                      {renderMessageContent(msg)}
                      {!isSticker && (
                        <p
                          className={`text-[10px] mt-1 flex items-center gap-1 justify-end ${
                            isMine ? "opacity-70" : "text-muted-foreground"
                          }`}
                        >
                          {formatClock(msg.createdAt)} {renderStatusChecks(msg)}
                        </p>
                      )}
                      {renderReactions(msg)}
                    </div>
                  </div>
                  <div className={`flex gap-1 mt-0.5 ${isMine ? "pr-1" : "pl-1"}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(msg);
                        messageInputRef.current?.focus();
                      }}
                      className="text-[11px] text-muted-foreground hover:text-foreground px-1"
                      title="Responder"
                      aria-label="Responder mensagem"
                    >
                      ↩ Responder
                    </button>
                    <button
                      type="button"
                      onClick={() => setReactionFor(reactionFor === msg.id ? null : msg.id)}
                      className="text-[11px] text-muted-foreground hover:text-foreground px-1"
                      title="Reagir com emoji"
                      aria-label="Reagir com emoji"
                    >
                      {myReaction ? (
                        <span className="inline-flex items-center gap-1">
                          <Emoji emoji={myReaction.emoji} size={13} /> Reagido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Emoji emoji="😊" size={13} /> Reagir
                        </span>
                      )}
                    </button>
                  </div>
                  {reactionFor === msg.id && (
                    <div className="flex gap-1 mt-1 p-1.5 rounded-full bg-muted shadow-sm">
                      {REACTION_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => reactMutation.mutate({ messageId: msg.id, emoji })}
                          className="p-0.5 hover:scale-125 transition-transform"
                          aria-label={`Reagir com ${emoji}`}
                        >
                          <Emoji emoji={emoji} size={22} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {showPicker && (
          <div className="border rounded-2xl p-3 mb-3">
            <p className="text-xs font-medium mb-2">Stickers</p>
            <div className="grid grid-cols-6 gap-2 mb-3">
              {STICKERS.map((sticker) => (
                <button
                  key={sticker.code}
                  type="button"
                  onClick={() => handleSendSticker(sticker.code)}
                  className="p-1 hover:bg-muted rounded-xl transition-colors"
                  title={sticker.label}
                  aria-label={`Enviar sticker ${sticker.label}`}
                  data-testid={`sticker-${sticker.label}`}
                >
                  <Emoji emoji={sticker.code} size={32} label={sticker.label} />
                </button>
              ))}
            </div>
            <p className="text-xs font-medium mb-2">Emojis</p>
            <EmojiPicker onSelect={(emoji) => setMessage((prev) => prev + emoji)} />

            <p className="text-xs font-medium mt-4 mb-2">Minhas figurinhas</p>
            <input
              ref={stickerInputRef}
              type="file"
              accept="image/png,image/webp,image/jpeg"
              className="hidden"
              onChange={(e) => handleStickerFilePicked(e.target.files?.[0])}
              data-testid="input-add-sticker"
            />
            {customStickers.length > 0 && (
              <div className="grid grid-cols-6 gap-2 mb-2">
                {customStickers.map((sticker) => (
                  <button
                    key={sticker.id}
                    type="button"
                    onClick={() => handleSendCustomSticker(sticker)}
                    className="p-1 hover:bg-muted rounded-xl transition-colors"
                    title={sticker.name ?? "Figurinha"}
                    aria-label={`Enviar figurinha ${sticker.name ?? ""}`}
                  >
                    <img
                      src={`data:${sticker.mime};base64,${sticker.imageData}`}
                      alt={sticker.name ?? "Figurinha"}
                      className="w-10 h-10 object-contain mx-auto"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => stickerInputRef.current?.click()}
              disabled={isImportingSticker}
              data-testid="button-add-sticker"
            >
              {isImportingSticker ? "Importando..." : "+ Adicionar figurinha (PNG/WebP/JPG)"}
            </Button>
            <p className="text-[11px] text-muted-foreground mt-1">
              Traga uma figurinha sua, salva de outro app — ela fica no picker dos dois.
            </p>

            {isGifSearchEnabled() && (
              <div className="mt-4">
                <p className="text-xs font-medium mb-2">Buscar GIF</p>
                <div className="flex gap-2">
                  <Input
                    value={gifQuery}
                    onChange={(e) => setGifQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleGifSearch();
                    }}
                    placeholder="Ex.: amor, parabéns..."
                  />
                  <Button size="sm" onClick={handleGifSearch} disabled={gifSearching || !gifQuery.trim()}>
                    Buscar
                  </Button>
                </div>
                {gifResults.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {gifResults.map((gif) => (
                      <button key={gif.id} type="button" onClick={() => handleSendGif(gif)} className="hover:opacity-80">
                        <img src={gif.previewUrl || gif.url} alt={gif.title || "GIF"} className="w-full rounded-lg" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {replyTo && (
          <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl bg-muted text-sm">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold">
                Respondendo a {replyTo.senderId === currentUser?.id ? "você" : replyTo.senderName}
              </p>
              <p className="text-xs text-muted-foreground truncate">{messagePreview(replyTo)}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-muted-foreground hover:text-foreground px-1"
              aria-label="Cancelar resposta"
            >
              ✕
            </button>
          </div>
        )}

        {isRecording ? (
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 recording-pulse" />
            <span className="text-sm font-medium flex-1">
              Gravando {formatDuration(recordingSeconds)} — sem limite de tempo, toque em parar para enviar
            </span>
            <Button variant="outline" size="sm" onClick={() => stopRecording(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={() => stopRecording(true)}>
              Parar e enviar
            </Button>
          </div>
        ) : (
          <div className="flex gap-2 items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoPicked(e.target.files?.[0])}
              data-testid="input-chat-photo"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto || sendMutation.isPending}
              title="Enviar foto"
              aria-label="Enviar foto"
              data-testid="button-chat-photo"
            >
              <i className="fas fa-camera"></i>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={startRecording}
              disabled={sendMutation.isPending}
              title="Gravar mensagem de voz"
              aria-label="Gravar mensagem de voz"
              data-testid="button-chat-voice"
            >
              <i className="fas fa-microphone"></i>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowPicker((v) => !v)}
              title="Stickers e emojis"
              aria-label="Abrir stickers e emojis"
              data-testid="button-chat-stickers"
            >
              <i className="far fa-smile"></i>
            </Button>
            <Input
              ref={messageInputRef}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                notifyTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSendText();
              }}
              placeholder={isUploadingPhoto ? "Enviando foto..." : "Escreva uma mensagem..."}
              maxLength={1000}
              data-testid="input-chat-message"
            />
            <Button
              onClick={handleSendText}
              disabled={!message.trim() || sendMutation.isPending}
              data-testid="button-send-chat-message"
            >
              Enviar
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
