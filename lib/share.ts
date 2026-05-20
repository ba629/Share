import QRCode from "qrcode";
import generatePromptPayPayload from "promptpay-qr";
import { normalizePromptPayNumber } from "@/lib/fairmeal";

const MIN_SHARE_IMAGE_BYTES = 10_000;

export async function exportElementToPng(element: HTMLElement | null, fileName: string): Promise<File> {
  if (!element) throw new Error("share-element-not-ready");
  if (element.offsetWidth <= 0 || element.offsetHeight <= 0) {
    throw new Error("share-element-not-visible");
  }

  await waitForShareMedia(element);
  const { toBlob } = await import("html-to-image");

  const blob = await toBlob(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    style: {
      position: "relative",
      left: "0",
      top: "0",
      right: "auto",
      bottom: "auto",
      zIndex: "0",
      opacity: "1",
      transform: "none",
      margin: "0",
      backgroundColor: "#ffffff"
    },
    filter: (node) => {
      if (!(node instanceof HTMLElement)) return true;
      return node.dataset.shareExclude !== "true";
    }
  });

  if (!blob || blob.size < MIN_SHARE_IMAGE_BYTES) {
    throw new Error("share-image-too-small");
  }
  await assertImageHasVisibleContent(blob);

  return new File([blob], fileName, { type: "image/png" });
}

export async function shareImageOrDownload(
  file: File,
  fallbackName: string,
  text?: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const navigatorWithShare = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  const shareData: ShareData = {
    files: [file],
    title: fallbackName,
    ...(text ? { text } : {})
  };

  if (
    typeof navigatorWithShare.share === "function" &&
    (!navigatorWithShare.canShare || navigatorWithShare.canShare(shareData))
  ) {
    try {
      await navigatorWithShare.share(shareData);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      throw error;
    }
  }

  if (text) {
    await navigator.clipboard.writeText(text);
  }
  downloadFile(file, fallbackName);
  return "downloaded";
}

export async function generatePromptPayQrWithoutAmount(promptPayCode: string): Promise<string> {
  const payload = generatePromptPayPayload(normalizePromptPayNumber(promptPayCode));
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 420
  });
}

export async function dataUrlToFile(dataUrl: string, fileName: string): Promise<File> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || "image/png" });
}

export function downloadDataUrl(dataUrl: string, fileName: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  link.click();
}

function downloadFile(file: File, fallbackName: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function waitForShareMedia(element: HTMLElement) {
  const qrNode = element.querySelector("[data-share-qr]");
  if (!qrNode) throw new Error("share-qr-not-ready");

  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(
    images.map((image) => {
      if (image.complete && image.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve, reject) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => reject(new Error("โหลดรูปสำหรับ export ไม่สำเร็จ")), {
          once: true
        });
      });
    })
  );

  const canvases = Array.from(element.querySelectorAll("canvas"));
  canvases.forEach((canvas) => {
    if (canvas.width <= 0 || canvas.height <= 0) {
      throw new Error("share-canvas-not-ready");
    }
  });

  await waitForAnimationFrame();
  await waitForAnimationFrame();
}

async function assertImageHasVisibleContent(blob: Blob) {
  const image = await loadImageFromBlob(blob);
  const width = Math.max(1, Math.min(96, image.naturalWidth || image.width));
  const height = Math.max(1, Math.min(144, image.naturalHeight || image.height));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;

  context.drawImage(image, 0, 0, width, height);
  const data = context.getImageData(0, 0, width, height).data;
  let visiblePixels = 0;
  for (let index = 0; index < data.length; index += 16) {
    const red = data[index] ?? 255;
    const green = data[index + 1] ?? 255;
    const blue = data[index + 2] ?? 255;
    const alpha = data[index + 3] ?? 0;
    if (alpha > 24 && (red < 245 || green < 245 || blue < 245)) {
      visiblePixels += 1;
      if (visiblePixels >= 8) return;
    }
  }

  throw new Error("share-image-blank");
}

function loadImageFromBlob(blob: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("share-image-load-failed"));
    };
    image.src = url;
  });
}

function waitForAnimationFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}
