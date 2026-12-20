import { translateText } from '@/shared/contexts/LanguageContext';

export default function LoadingIndicator({
  className = '',
  size = 'medium',
  variant = 'inline'
}) {
  return (
    <div
      className={`project-loader project-loader--${size} project-loader--${variant} ${className}`.trim()}
      role="status"
      aria-label={translateText('Loading...')}
      aria-live="polite"
    >
      <span className="project-loader__orb" aria-hidden="true">
        <span className="project-loader__ring">
          <span className="project-loader__ring-inner">
            <span className="project-loader__core" />
          </span>
        </span>
      </span>
    </div>
  );
}
