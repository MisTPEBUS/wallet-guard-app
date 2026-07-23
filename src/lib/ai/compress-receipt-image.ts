"use client";

const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;
const MAX_RECEIPT_WIDTH = 1600;
const JPEG_QUALITY = 0.8;

const supportedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
]);

function fileExtension(file: File): string {
  return file.name.split(".").at(-1)?.toLocaleLowerCase() ?? "";
}

function isHeic(file: File): boolean {
  const extension = fileExtension(file);
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    extension === "heic" ||
    extension === "heif"
  );
}

function isSupported(file: File): boolean {
  const extension = fileExtension(file);
  return (
    supportedTypes.has(file.type) ||
    extension === "jpg" ||
    extension === "jpeg" ||
    extension === "png" ||
    extension === "heic" ||
    extension === "heif"
  );
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          isHeic(file)
            ? "此瀏覽器無法讀取 HEIC，請先轉成 JPEG 或 PNG"
            : "無法讀取圖片，請選擇其他檔案",
        ),
      );
    };
    image.src = url;
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("圖片壓縮失敗，請再試一次"));
      },
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}

export async function compressReceiptImage(file: File): Promise<File> {
  if (!isSupported(file)) {
    throw new Error("僅支援 JPEG、PNG 或 HEIC 圖片");
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error("圖片大小不可超過 8MB");
  }

  const image = await loadImage(file);
  const scale = Math.min(1, MAX_RECEIPT_WIDTH / image.naturalWidth);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("此瀏覽器無法壓縮圖片");
  }
  context.drawImage(image, 0, 0, width, height);

  const blob = await canvasToJpeg(canvas);
  const baseName = file.name.replace(/\.[^.]+$/, "") || "receipt";
  return new File([blob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}
