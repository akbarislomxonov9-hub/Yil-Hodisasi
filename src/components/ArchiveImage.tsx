import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ArchiveImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  imgClassName?: string;
}

export function ArchiveImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = 'w-full h-full object-cover',
}: ArchiveImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-paper-alt border border-rule text-ink-muted p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-7 h-7 mb-2 text-lapis" aria-hidden="true" />
        <p className="font-serif text-sm text-ink">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-paper-alt ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${imgClassName} transition-opacity duration-200`}
        loading="lazy"
      />
    </div>
  );
}
