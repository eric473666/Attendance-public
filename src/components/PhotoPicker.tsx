"use client";

import { useRef, useState } from "react";
import { Camera, Image as ImageIcon, Trash2 } from "lucide-react";

type Preview = {
  name: string;
  url: string;
};

type ExistingPhoto = {
  id: string;
  fileUrl: string;
  fileName: string | null;
};

type VisiblePhoto = {
  key: string;
  url: string;
  alt: string;
  state: string;
  photoId?: string;
};

const maxPhotoCount = 4;

export function PhotoPicker({
  existingPhotos,
  lessonId,
  disabled = false,
}: {
  existingPhotos: ExistingPhoto[];
  lessonId: string;
  disabled?: boolean;
}) {
  const [photos, setPhotos] = useState<ExistingPhoto[]>(existingPhotos);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [activePhoto, setActivePhoto] = useState<VisiblePhoto | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const existingCount = photos.length;
  const selectedCount = previews.length;
  const totalCount = existingCount + selectedCount;
  const slots = Array.from({ length: maxPhotoCount });
  const helperText = uploading
    ? "正在上传..."
    : error || (totalCount > maxPhotoCount ? "已超过 4 张，请删除后再上传。" : totalCount === 0 ? "提交前至少上传 1 张。" : "照片已保存。");

  function clearPreviews(items = previews) {
    for (const preview of items) URL.revokeObjectURL(preview.url);
  }

  async function uploadFiles(files: FileList | null) {
    if (disabled || uploading) return;
    clearPreviews();
    setError("");
    const nextFiles = Array.from(files ?? []).slice(0, Math.max(0, maxPhotoCount - existingCount));
    const nextPreviews = nextFiles.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
    setPreviews(nextPreviews);

    if (nextFiles.length === 0) {
      setPreviews([]);
      formRef.current?.reset();
      return;
    }
    if (existingCount + nextFiles.length > maxPhotoCount) {
      setError("每节课最多上传 4 张课堂照片。");
      return;
    }

    const body = new FormData();
    for (const file of nextFiles) body.append("photos", file);

    setUploading(true);
    try {
      const response = await fetch(`/api/lessons/${lessonId}/photos`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "照片上传失败");
      const saved = Array.isArray(data.photos) ? (data.photos as ExistingPhoto[]) : [];
      setPhotos((current) => [...current, ...saved]);
      clearPreviews(nextPreviews);
      setPreviews([]);
      formRef.current?.reset();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "照片上传失败");
    } finally {
      setUploading(false);
    }
  }

  async function deletePhoto(photoId: string) {
    if (disabled || uploading) return;
    setError("");
    try {
      const response = await fetch(`/api/lessons/${lessonId}/photos/${photoId}/delete`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "照片删除失败");
      setPhotos((current) => current.filter((photo) => photo.id !== photoId));
      setActivePhoto((current) => (current?.photoId === photoId ? null : current));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "照片删除失败");
    }
  }

  const visiblePhotos: VisiblePhoto[] = [
    ...photos.map((photo) => ({
      key: photo.id,
      url: photo.fileUrl,
      alt: photo.fileName ?? "课堂照片",
      state: "已保存",
      photoId: photo.id,
    })),
    ...previews.map((photo) => ({ key: photo.url, url: photo.url, alt: photo.name, state: uploading ? "上传中" : "待上传" })),
  ].slice(0, maxPhotoCount);

  return (
    <form ref={formRef} className="photo-picker" onSubmit={(event) => event.preventDefault()}>
      <p className={`subtle ${error ? "form-error" : ""}`}>
        已保存 {Math.min(existingCount, maxPhotoCount)}/{maxPhotoCount} 张。{helperText}
      </p>
      <div className="upload-actions">
        <label className="upload-choice">
          <span>拍照</span>
          <Camera size={24} />
          <input disabled={disabled || uploading} type="file" name="photos" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => uploadFiles(event.target.files)} />
        </label>
        <label className="upload-choice">
          <span>图库</span>
          <ImageIcon size={24} />
          <input disabled={disabled || uploading} type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadFiles(event.target.files)} />
        </label>
        <button className="btn upload-submit" type="button" disabled>
          {uploading ? "上传中" : "自动上传"}
        </button>
      </div>
      <div className="photo-slots" aria-label="课堂照片槽位">
        {slots.map((_, index) => {
          const photo = visiblePhotos[index];
          return (
            <div className={`photo-slot ${photo ? "filled" : ""}`} key={photo?.key ?? index}>
              {photo ? (
                <>
                  <button className="photo-slot-preview" type="button" onClick={() => setActivePhoto(photo)}>
                    <img src={photo.url} alt={photo.alt} />
                  </button>
                  <span>{photo.state}</span>
                  {photo.photoId && !disabled ? (
                    <button
                      className="photo-delete-button"
                      type="button"
                      onClick={() => deletePhoto(photo.photoId!)}
                      title="删除这张照片"
                      aria-label="删除这张照片"
                    >
                      <Trash2 size={16} />
                    </button>
                  ) : null}
                </>
              ) : (
                <span className="photo-slot-empty">{index + 1}</span>
              )}
            </div>
          );
        })}
      </div>
      {activePhoto ? (
        <div className="modal-backdrop photo-lightbox" role="dialog" aria-modal="true" onClick={() => setActivePhoto(null)}>
          <div className="photo-lightbox-panel" onClick={(event) => event.stopPropagation()}>
            <button className="photo-lightbox-close" type="button" onClick={() => setActivePhoto(null)}>关闭</button>
            <img src={activePhoto.url} alt={activePhoto.alt} />
            <span>{activePhoto.alt}</span>
          </div>
        </div>
      ) : null}
    </form>
  );
}
