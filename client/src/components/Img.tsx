import type { ImageDTO } from '@arka/shared';
import type { ImgHTMLAttributes } from 'react';

/** Responsive image with srcset, explicit size (no layout shift) and lazy loading by default. */
export function Img({
  image,
  sizes = '(max-width: 576px) 90vw, 400px',
  priority = false,
  alt,
  ...rest
}: { image: ImageDTO | null | undefined; sizes?: string; priority?: boolean } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  if (!image) return null;
  return (
    <img
      src={image.src}
      srcSet={image.srcset || undefined}
      sizes={image.srcset ? sizes : undefined}
      width={image.width}
      height={image.height}
      alt={alt ?? image.alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      // @ts-expect-error fetchpriority is valid HTML, React 19 passes it through
      fetchpriority={priority ? 'high' : undefined}
      {...rest}
    />
  );
}
