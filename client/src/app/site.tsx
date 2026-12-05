import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SiteDTO } from '@arka/shared';
import { api, useLang } from '../lib/lang';
import { useApi } from '../lib/api';

interface EnquiryTarget {
  productIds?: number[];
  productName?: string;
}

interface SiteCtx {
  site: SiteDTO | undefined;
  openEnquiry: (t?: EnquiryTarget) => void;
  enquiry: EnquiryTarget | null;
  closeEnquiry: () => void;
  compare: string[];
  toggleCompare: (slug: string, categorySlug: string) => 'added' | 'removed' | 'max' | 'replaced';
  clearCompare: () => void;
  compareCategory: string | null;
}

const Ctx = createContext<SiteCtx | null>(null);
const COMPARE_KEY = 'arka.compare';

export function SiteProvider({ children }: { children: ReactNode }) {
  const lang = useLang();
  const { data: site } = useApi<SiteDTO>(api('/site', lang));
  const [enquiry, setEnquiry] = useState<EnquiryTarget | null>(null);
  const [compareState, setCompareState] = useState<{ cat: string | null; slugs: string[] }>(() => {
    try {
      return JSON.parse(localStorage.getItem(COMPARE_KEY) || '') as { cat: string | null; slugs: string[] };
    } catch {
      return { cat: null, slugs: [] };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareState));
    } catch {
      /* private mode */
    }
  }, [compareState]);

  const toggleCompare = useCallback(
    (slug: string, categorySlug: string) => {
      const { cat, slugs } = compareState;
      if (slugs.includes(slug)) {
        const next = slugs.filter((s) => s !== slug);
        setCompareState({ cat: next.length ? cat : null, slugs: next });
        return 'removed' as const;
      }
      if (cat && cat !== categorySlug) {
        setCompareState({ cat: categorySlug, slugs: [slug] });
        return 'replaced' as const;
      }
      if (slugs.length >= 3) return 'max' as const;
      setCompareState({ cat: categorySlug, slugs: [...slugs, slug] });
      return 'added' as const;
    },
    [compareState],
  );

  const value = useMemo<SiteCtx>(
    () => ({
      site,
      enquiry,
      openEnquiry: (t) => setEnquiry(t ?? {}),
      closeEnquiry: () => setEnquiry(null),
      compare: compareState.slugs,
      compareCategory: compareState.cat,
      toggleCompare,
      clearCompare: () => setCompareState({ cat: null, slugs: [] }),
    }),
    [site, enquiry, compareState, toggleCompare],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSite(): SiteCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSite outside SiteProvider');
  return c;
}
