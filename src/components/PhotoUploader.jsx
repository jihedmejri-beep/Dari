import { useRef, useState } from 'react';
import { LoaderCircle, ScanLine, ShieldCheck, UploadCloud, X } from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 12 * 1024 * 1024;

export default function PhotoUploader({ photos, onChange, max = 5, hint }) {
  const { t } = useI18n();
  const { toast } = useApp();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);

  const remaining = Math.max(0, max - photos.length - uploading);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    if (files.length > remaining) {
      toast(t('sell.maxPhotos', { count: max }), 'info');
    }
    const batch = files.slice(0, remaining);
    if (!batch.length) return;

    let current = [...photos];
    for (const file of batch) {
      if (!ACCEPTED.includes(file.type)) {
        toast(t('errors.UNSUPPORTED_IMAGE'), 'error');
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast(t('errors.IMAGE_TOO_LARGE'), 'error');
        continue;
      }
      setUploading((count) => count + 1);
      try {
        const data = await api.uploadPhoto(file);
        const item = {
          uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          url: data.url,
          authenticity: data.authenticity,
        };
        current = [...current, item];
        onChange(current);
      } catch (error) {
        toast(errorText(error, t), 'error');
      } finally {
        setUploading((count) => Math.max(0, count - 1));
      }
    }
  };

  const onInputChange = async (event) => {
    const files = event.target.files;
    await handleFiles(files);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = async (event) => {
    event.preventDefault();
    setDragging(false);
    await handleFiles(event.dataTransfer.files);
  };

  const removePhoto = (uid) => {
    onChange(photos.filter((item) => item.uid !== uid));
  };

  return (
    <div className="photo-uploader">
      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((photo) => {
            const verified = photo.authenticity?.status === 'verified';
            const Icon = verified ? ShieldCheck : ScanLine;
            return (
              <div key={photo.uid || photo.url} className="photo-tile">
                <div className="photo-tile__img">
                  <img src={mediaUrl(photo.url)} alt="" />
                  <button
                    type="button"
                    className="photo-tile__remove"
                    onClick={() => removePhoto(photo.uid)}
                    aria-label={t('sell.removePhoto')}
                  >
                    <X size={15} />
                  </button>
                  <span className={`photo-tile__status ${verified ? 'is-verified' : ''}`.trim()}>
                    <Icon size={13} aria-hidden="true" />
                    {verified ? t('sell.verifiedCamera') : t('sell.verifiedNoAi')}
                  </span>
                </div>
              </div>
            );
          })}
          {Array.from({ length: uploading }).map((_, index) => (
            <div key={`uploading-${index}`} className="photo-tile photo-tile--loading">
              <LoaderCircle size={24} className="spin" aria-hidden="true" />
              <span>{t('sell.scanning')}</span>
            </div>
          ))}
        </div>
      )}

      {remaining > 0 && (
        <div
          className={`dropzone ${dragging ? 'is-dragging' : ''}`.trim()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <span className="dropzone__icon">
            <UploadCloud size={24} aria-hidden="true" />
          </span>
          <div className="dropzone__text">
            <button type="button" className="btn btn--soft btn--sm" onClick={() => inputRef.current?.click()}>
              {t('sell.addPhoto')}
            </button>
            <span>{hint}</span>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={onInputChange}
          />
        </div>
      )}
    </div>
  );
}
