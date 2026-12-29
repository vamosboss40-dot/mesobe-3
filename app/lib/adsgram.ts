const ADSGRAM_SDK = "https://sad.adsgram.ai/js/sad.min.js";
const TELEGRAM_SDK = "https://telegram.org/js/telegram-web-app.js";

declare global {
  interface Window {
    Adsgram?: {
      init(options: { blockId: string; debug?: boolean }): {
        show(): Promise<unknown>;
      };
    };
    Telegram?: { WebApp?: { initData: string; ready(): void } };
  }
}

const loading = new Map<string, Promise<void>>();

function loadScript(src: string) {
  let promise = loading.get(src);
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        loading.delete(src);
        reject(new Error("Could not load ads. Check your connection."));
      };
      document.head.appendChild(script);
    });
    loading.set(src, promise);
  }
  return promise;
}

export const loadAdsgram = () => loadScript(ADSGRAM_SDK);

export async function getTelegramInitData() {
  if (!window.Telegram?.WebApp) await loadScript(TELEGRAM_SDK);
  window.Telegram?.WebApp?.ready();
  return window.Telegram?.WebApp?.initData ?? "";
}

const controllers = new Map<
  string,
  ReturnType<NonNullable<Window["Adsgram"]>["init"]>
>();

export async function showAd(blockId: string, debug: boolean) {
  await loadAdsgram();
  if (!window.Adsgram) throw new Error("Could not load ads.");
  let controller = controllers.get(blockId);
  if (!controller) {
    controller = window.Adsgram.init({ blockId, ...(debug && { debug }) });
    controllers.set(blockId, controller);
  }
  await controller.show();
}
