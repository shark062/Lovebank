// Foto de perfil do usuário (a sua foto; a do parceiro vem do casal).
// Persistência: servidor (PUT/GET /api/users/:id/photo, coluna
// profile_photo — migração 0002) + cópia local por usuário e no aparelho
// (a tela de login, sem usuário logado, mostra a foto do aparelho).
import { useCallback, useEffect, useState } from "react";
import { api, getCurrentUser } from "@/lib/api";

/** Chave do aparelho: a foto do último usuário logado neste aparelho. */
export const DEVICE_PROFILE_PHOTO_KEY = "lovebank:profile-photo:device";

export function profilePhotoKey(userId: string | undefined | null): string {
  return userId ? `lovebank:profile-photo:${userId}` : DEVICE_PROFILE_PHOTO_KEY;
}

export const PROFILE_PHOTO_UPDATED_EVENT = "lovebank:profile-photo-updated";

export function notifyProfilePhotoUpdated(): void {
  try {
    window.dispatchEvent(new Event(PROFILE_PHOTO_UPDATED_EVENT));
  } catch {
    // ambiente sem window: ignora
  }
}

export function loadLocalProfilePhoto(userId: string | undefined | null): string | null {
  try {
    return localStorage.getItem(profilePhotoKey(userId));
  } catch {
    return null;
  }
}

function saveLocalProfilePhoto(userId: string | undefined | null, photo: string | null): void {
  try {
    if (photo) {
      localStorage.setItem(profilePhotoKey(userId), photo);
      // Espelho no aparelho: a tela de login mostra essa foto.
      localStorage.setItem(DEVICE_PROFILE_PHOTO_KEY, photo);
    } else {
      localStorage.removeItem(profilePhotoKey(userId));
      localStorage.removeItem(DEVICE_PROFILE_PHOTO_KEY);
    }
  } catch {
    // localStorage cheio/indisponível: a foto continua valendo na sessão
  }
}

// Comprime a foto escolhida para no máximo 512px, JPEG ~80%,
// e devolve como data URL pronta para guardar e mostrar.
export function compressProfilePhoto(file: File): Promise<string> {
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
      if (!ctx) return reject(new Error("Não foi possível processar a foto."));
      // Fundo branco: JPEG não tem transparência (PNG com fundo
      // transparente ficaria com o fundo preto).
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Não foi possível processar a foto."));
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ""));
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

/**
 * Foto de perfil do usuário logado, reativa em todo o app.
 * Na montagem busca a do servidor (que vence a local); se o servidor
 * ainda não tiver a coluna (migração 0002 pendente), fica só a local
 * e tenta sincronizar de novo na próxima troca.
 */
export function useProfilePhoto(): {
  photo: string | null;
  isSaving: boolean;
  /** Comprime, aplica na hora e sincroniza com o servidor. */
  setPhotoFile: (file: File) => Promise<void>;
  /** Remove a foto (local + servidor). */
  removePhoto: () => Promise<void>;
} {
  const userId = getCurrentUser()?.id;
  const [photo, setPhoto] = useState<string | null>(() => loadLocalProfilePhoto(userId));
  const [isSaving, setIsSaving] = useState(false);

  // Ao entrar: a foto do servidor vence a local.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api
      .getProfilePhoto()
      .then((serverPhoto) => {
        if (cancelled) return;
        if (serverPhoto) {
          saveLocalProfilePhoto(userId, serverPhoto);
          setPhoto(serverPhoto);
          notifyProfilePhotoUpdated();
        }
      })
      .catch(() => {
        // Sem servidor/migração: fica a foto local, como antes.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Outra tela trocou a foto? Atualiza sem recarregar.
  useEffect(() => {
    const onUpdate = () => setPhoto(loadLocalProfilePhoto(getCurrentUser()?.id));
    window.addEventListener(PROFILE_PHOTO_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(PROFILE_PHOTO_UPDATED_EVENT, onUpdate);
  }, []);

  const setPhotoFile = useCallback(
    async (file: File) => {
      const dataUrl = await compressProfilePhoto(file);
      setIsSaving(true);
      try {
        setPhoto(dataUrl);
        saveLocalProfilePhoto(userId, dataUrl);
        notifyProfilePhotoUpdated();
        try {
          await api.updateProfilePhoto(dataUrl);
        } catch {
          // Servidor sem a coluna ainda: a foto fica só neste aparelho
          // por enquanto e sincroniza na próxima troca.
        }
      } finally {
        setIsSaving(false);
      }
    },
    [userId],
  );

  const removePhoto = useCallback(async () => {
    setIsSaving(true);
    try {
      setPhoto(null);
      saveLocalProfilePhoto(userId, null);
      notifyProfilePhotoUpdated();
      try {
        await api.updateProfilePhoto(null);
      } catch {
        // idem acima: fica só local por enquanto.
      }
    } finally {
      setIsSaving(false);
    }
  }, [userId]);

  return { photo, isSaving, setPhotoFile, removePhoto };
}

/** Foto guardada no aparelho (para a tela de login, sem usuário logado). */
export function loadDeviceProfilePhoto(): string | null {
  try {
    return localStorage.getItem(DEVICE_PROFILE_PHOTO_KEY);
  } catch {
    return null;
  }
}
