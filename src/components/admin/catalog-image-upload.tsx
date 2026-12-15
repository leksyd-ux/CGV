"use client";

import { useRef, useState } from "react";
import { uploadCatalogImageAction } from "@/features/admin/media-actions";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;

async function loadImage(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not read this image."));
      img.src = objectUrl;
    });
    return image;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function prepareCatalogImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  const image = await loadImage(file);
  const largestSide = Math.max(image.width, image.height);
  const scale =
    largestSide > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / largestSide : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const shouldResize = scale < 1;
  const shouldCompress = file.size > MAX_IMAGE_BYTES;

  if (!shouldResize && !shouldCompress) return file;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.drawImage(image, 0, 0, width, height);

  const outputType =
    file.type === "image/png"
      ? "image/png"
      : file.type === "image/webp"
        ? "image/webp"
        : "image/jpeg";

  const qualities =
    outputType === "image/png" ? [undefined] : [0.82, 0.74, 0.66, 0.58];

  let smallest: Blob | null = null;
  for (const quality of qualities) {
    const blob =
      quality === undefined
        ? await canvasToBlob(canvas, outputType, 1)
        : await canvasToBlob(canvas, outputType, quality);
    if (!blob) continue;
    if (!smallest || blob.size < smallest.size) smallest = blob;
    if (blob.size <= MAX_IMAGE_BYTES) {
      smallest = blob;
      break;
    }
  }

  if (!smallest) return file;
  if (!shouldResize && smallest.size >= file.size) return file;

  const extension =
    outputType === "image/png"
      ? "png"
      : outputType === "image/webp"
        ? "webp"
        : "jpg";
  const name = file.name.replace(/\.[^.]+$/, "") || "catalog-image";
  return new File([smallest], `${name}.${extension}`, {
    type: outputType,
    lastModified: Date.now(),
  });
}

export function CatalogImageUpload({
  onUploaded,
  disabled = false,
}: {
  onUploaded: (url: string) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file || pending) return;
    setPending(true);
    setError(null);
    setStatus(null);
    try {
      const prepared = await prepareCatalogImage(file);
      if (prepared.size > MAX_IMAGE_BYTES) {
        setError("Image is still over 5 MB after resizing. Choose a smaller image.");
        return;
      }
      const formData = new FormData();
      formData.set("file", prepared);
      const result = await uploadCatalogImageAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onUploaded(result.data.url);
      setStatus(
        prepared.size < file.size
          ? "Image optimized and uploaded."
          : "Image uploaded.",
      );
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setError("Could not prepare this image. Please try another file.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-small-spacing rounded-medium border border-dashed border-outline-variant bg-background p-base-spacing">
      <label
        htmlFor="catalog-image-file"
        className="font-body text-label-large text-text"
      >
        Upload image
      </label>
      <input
        ref={inputRef}
        id="catalog-image-file"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || pending}
        onChange={(event) => void handleFile(event.target.files?.[0])}
        className="font-body text-body-small text-text-muted"
      />
      <p className="font-body text-body-small text-text-muted">
        JPG, PNG or WebP. Large photos are resized before upload (max 5 MB).
      </p>
      {pending ? (
        <p role="status" className="font-body text-body-small text-text-muted">
          Preparing upload...
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="font-body text-body-small text-error">
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className="font-body text-body-small text-success">
          {status}
        </p>
      ) : null}
    </div>
  );
}
