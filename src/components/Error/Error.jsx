import './Error.scss';

export default function Error({ title = 'Error', message = 'Something went wrong', actionLabel, onRetry }) {
  return (
    <div className="error-box">
      <p className="error-box__label">{title}</p>
      <p className="error-box__message">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="error-box__btn">
          {actionLabel || 'Retry'}
        </button>
      )}
    </div>
  );
}
