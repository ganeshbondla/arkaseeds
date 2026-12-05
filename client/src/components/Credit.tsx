import type { CreditDTO } from '@arka/shared';

/** "Designed & developed by XYZ" – set with CREDIT_NAME / CREDIT_URL / CREDIT_TEXT in the server .env */
export function Credit({ credit, className }: { credit: CreditDTO | null | undefined; className?: string }) {
  if (!credit) return null;
  return (
    <span className={`credit ${className ?? ''}`}>
      {credit.text}{' '}
      {credit.url ? (
        <a href={credit.url} target="_blank" rel="noopener">
          {credit.name}
        </a>
      ) : (
        <strong>{credit.name}</strong>
      )}
    </span>
  );
}
