// PWA: registro do service worker + evento de instalação do navegador.
// O botão "Instalar app" só aparece quando o navegador permite instalar
// (evento beforeinstallprompt); em outros casos, mostra como instalar
// manualmente (menu do navegador > "Instalar app" / "Adicionar à tela inicial").

let deferredPrompt: any = null;
let installAvailable = false;
const listeners = new Set<() => void>();

export function isInstallAvailable(): boolean {
  return installAvailable;
}

export function onInstallAvailabilityChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    deferredPrompt = e;
    installAvailable = true;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installAvailable = false;
    notify();
  });
}

export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  installAvailable = false;
  notify();
  return choice?.outcome === "accepted";
}

export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  // Só em produção: em dev o Vite serve os arquivos de outro jeito.
  if (!import.meta.env.PROD) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sem service worker o app continua funcionando online normalmente.
    });
  });
}
