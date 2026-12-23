import { useEffect, useState } from 'react';
import { CircleCheck, Flag } from 'lucide-react';
import { api } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import { Modal, Spinner } from './Ui.jsx';

export default function ReportModal({ open, onClose, targetType, targetId, targetLabel }) {
  const { t } = useI18n();
  const { user, openAuth, toast } = useApp();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
      setBusy(false);
      setDone(false);
    }
  }, [open, targetType, targetId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!user) {
      onClose?.();
      openAuth('login');
      return;
    }
    setError('');
    if (reason.trim().length < 4) {
      setError(t('errors.INVALID_REASON'));
      return;
    }
    setBusy(true);
    try {
      await api.report({ targetType, targetId, reason: reason.trim() });
      setDone(true);
      toast(t('report.success'), 'success');
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={done ? undefined : t('report.title')} size="sm">
      {done ? (
        <div className="offer-success">
          <span className="state-card__icon state-card__icon--success">
            <CircleCheck size={34} aria-hidden="true" />
          </span>
          <h3>{t('report.success')}</h3>
          <p>{t('report.successText')}</p>
          <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
            {t('report.close')}
          </button>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <p className="modal-lead">{t('report.sub')}</p>
          {targetLabel && <div className="report-target">{targetLabel}</div>}
          <div className="field">
            <label htmlFor="report-reason">{t('report.reason')}</label>
            <textarea
              id="report-reason"
              rows={4}
              maxLength={400}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('report.placeholder')}
              required
              minLength={4}
              autoFocus
            />
          </div>
          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--danger" disabled={busy}>
              {busy ? <Spinner size={17} /> : <Flag size={17} aria-hidden="true" />}
              {busy ? t('report.sending') : t('report.submit')}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
