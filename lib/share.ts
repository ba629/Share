import { toPng } from "html-to-image";
import QRCode from "qrcode";
import generatePromptPayPayload from "promptpay-qr";
import { normalizePromptPayNumber } from "@/lib/fairmeal";

export async function exportElementToPng(elementId: string): Promise<File> {
  const element = document.getElementById(elementId);
  if (!element) throw new Error("ไม่พบการ์ดสำหรับ export");

  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#ffffff"
  });

  return dataUrlToFile(dataUrl, `${elementId}.png`);
}

export async function shareImageOrDownload(
  file: File,
  fallbackName: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const navigatorWithShare = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  const shareData: ShareData = {
    files: [file],
    title: fallbackName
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
