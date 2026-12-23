import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Heart,
  MessageCircle,
  MessageCircleQuestion,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import { api, mediaUrl } from '../api.js';
import { errorText, useI18n } from '../i18n.jsx';
import { useApp } from '../state.jsx';
import ReportModal from './ReportModal.jsx';
import { Avatar, DealBadge, Spinner } from './Ui.jsx';

export default function PostCard({ post, onUpdate }) {
  const { t, localized, formatPrice, formatRelative } = useI18n();
  const { user, openAuth, toast } = useApp();
  const [liked, setLiked] = useState(Boolean(post.likedByMe));
  const [likeCount, setLikeCount] = useState(post.likeCount ?? post.likes?.length ?? 0);
  const [likeBusy, setLikeBusy] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setLiked(Boolean(post.likedByMe));
    setLikeCount(post.likeCount ?? post.likes?.length ?? 0);
    setComments(post.comments || []);
  }, [post]);

  const title = localized(post.title);
  const body = localized(post.body);
  const images = post.images || [];

  const toggleLike = async () => {
    if (!user) {
      openAuth('login');
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const data = await api.likePost(post.id);
      setLiked(data.liked);
      setLikeCount(data.likeCount);
      onUpdate?.({ ...post, likedByMe: data.liked, likeCount: data.likeCount });
    } catch (error) {
      toast(errorText(error, t), 'error');
    } finally {
      setLikeBusy(false);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!user) {
      openAuth('login');
      return;
    }
    const text = commentText.trim();
    if (text.length < 2) {
      setCommentError(t('errors.INVALID_COMMENT'));
      return;
    }
    if (text.length > 600) {
      setCommentError(t('errors.COMMENT_TOO_LONG'));
      return;
    }
    setCommentError('');
    setCommentBusy(true);
    try {
      const data = await api.addComment(post.id, text);
      const nextComments = [...comments, data.comment];
      setComments(nextComments);
      setCommentText('');
      toast(t('community.commentSuccess'), 'success');
      onUpdate?.({
        ...post,
        comments: nextComments,
        commentCount: (post.commentCount || comments.length) + 1,
      });
    } catch (error) {
      setCommentError(errorText(error, t));
    } finally {
      setCommentBusy(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/community#post-${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: body.slice(0, 120), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast(t('community.shareCopied'), 'success');
    } catch (error) {
      if (error?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(url);
          toast(t('community.shareCopied'), 'success');
        } catch {
          toast(t('listing.shareUnsupported'), 'info');
        }
      }
    }
  };

  const handleReport = () => {
    if (!user) {
      openAuth('login');
      return;
    }
    setReportOpen(true);
  };

  const questionImages = !post.listing ? images : [];

  return (
    <article id={`post-${post.id}`} className={`post-card post-card--${post.type}`}>
      <header className="post-card__head">
        <div className="post-author">
          <Avatar user={post.author} size="md" />
          <div className="post-author__text">
            <strong>{post.author?.name || t('messages.system')}</strong>
            <span>
              {formatRelative(post.createdAt)}
              {post.author?.city ? ` · ${t(`cities.${post.author.city}`)}` : ''}
            </span>
          </div>
        </div>
        <div className="post-card__head-right">
          <span className={`post-type post-type--${post.type}`}>
            {post.type === 'deal' ? <Sparkles size={13} aria-hidden="true" /> : <MessageCircleQuestion size={13} aria-hidden="true" />}
            {post.type === 'deal' ? t('community.deal') : t('community.question')}
          </span>
          <button type="button" className="post-report" onClick={handleReport} title={t('community.report')} aria-label={t('community.report')}>
            <span>{t('community.report')}</span>
          </button>
        </div>
      </header>

      <div className="post-card__content">
        <h3 className="post-card__title">{title}</h3>
        <p className="post-card__body">{body}</p>
      </div>

      {post.listing && (
        <Link to={`/listing/${post.listing.id}`} className="post-listing">
          <div className="post-listing__img">
            {post.listing.images?.[0]?.url ? (
              <img src={mediaUrl(post.listing.images[0].url)} alt={localized(post.listing.title)} />
            ) : null}
            {post.listing.deal && <DealBadge deal={post.listing.deal} />}
          </div>
          <div className="post-listing__info">
            <span className="post-listing__eyebrow">{t('community.relatedItem')}</span>
            <strong>{localized(post.listing.title)}</strong>
            <div className="post-listing__meta">
              <span className="post-listing__price">{formatPrice(post.listing.price)}</span>
              <span>{t(`categories.${post.listing.category}`)}</span>
              <span>{t(`cities.${post.listing.city}`)}</span>
            </div>
            <span className="post-listing__cta">
              {t('community.viewListing')}
              <ArrowUpRight size={16} aria-hidden="true" className="rtl-flip" />
            </span>
          </div>
        </Link>
      )}

      {questionImages.length > 0 && (
        <div className={`post-media ${questionImages.length > 1 ? 'post-media--multi' : ''}`.trim()}>
          {questionImages.slice(0, 3).map((image) => (
            <div key={image.url} className="post-media__item">
              <img src={mediaUrl(image.url)} alt={title} loading="lazy" />
            </div>
          ))}
        </div>
      )}

      <footer className="post-card__footer">
        <button
          type="button"
          className={`post-action ${liked ? 'is-liked' : ''}`.trim()}
          onClick={toggleLike}
          disabled={likeBusy}
          aria-pressed={liked}
        >
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
          <span>{t('community.like')}</span>
          {likeCount > 0 && <span className="post-action__count">{likeCount}</span>}
        </button>
        <button
          type="button"
          className={`post-action ${commentsOpen ? 'is-active' : ''}`.trim()}
          onClick={() => setCommentsOpen((value) => !value)}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={18} aria-hidden="true" />
          <span>{comments.length || post.commentCount || 0}</span>
        </button>
        <button type="button" className="post-action post-action--share" onClick={share}>
          <Share2 size={17} aria-hidden="true" />
          <span>{t('community.share')}</span>
        </button>
      </footer>

      {commentsOpen && (
        <section className="post-comments" aria-label={t('community.comments')}>
          {comments.length === 0 ? (
            <p className="post-comments__empty">{t('community.beFirst')}</p>
          ) : (
            <ul className="comment-list">
              {comments.map((comment) => (
                <li key={comment.id} className="comment-item">
                  <Avatar user={comment.author} size="sm" />
                  <div className="comment-item__body">
                    <div className="comment-item__head">
                      <strong>{comment.author?.name || t('messages.system')}</strong>
                      <span>{formatRelative(comment.createdAt)}</span>
                    </div>
                    <p>{localized(comment.body)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form className="comment-form" onSubmit={submitComment}>
            {user ? <Avatar user={user} size="sm" /> : null}
            <div className="comment-form__field">
              <input
                type="text"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder={t('community.commentPlaceholder')}
                maxLength={600}
                aria-label={t('community.addComment')}
              />
              <button type="submit" className="btn btn--dark btn--sm" disabled={commentBusy}>
                {commentBusy ? <Spinner size={15} /> : <Send size={15} aria-hidden="true" className="rtl-flip" />}
                {commentBusy ? '' : t('community.post')}
              </button>
            </div>
          </form>
          {commentError && (
            <div className="form-alert" role="alert">
              {commentError}
            </div>
          )}
        </section>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="post"
        targetId={post.id}
        targetLabel={title}
      />
    </article>
  );
}
