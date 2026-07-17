import { useState, useEffect } from 'react';

// Shared breakpoints for the handful of pages whose layout can't be done
// with pure CSS (fixed multi-column grids built as inline style objects,
// which can't carry @media rules). Mirrors the phone/tablet/laptop/desktop
// tiers used elsewhere in the app (e.g. AdminLayout's sidebar collapse).
const MOBILE_MAX = 640;
const TABLET_MAX = 1024;

function classify(width) {
  if (width < MOBILE_MAX) return 'mobile';
  if (width < TABLET_MAX) return 'tablet';
  return 'desktop';
}

export default function useViewport() {
  const [tier, setTier] = useState(() =>
    classify(typeof window === 'undefined' ? 1280 : window.innerWidth)
  );

  useEffect(() => {
    const onResize = () => setTier(classify(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return { tier, isMobile: tier === 'mobile', isTablet: tier === 'tablet', isDesktop: tier === 'desktop' };
}
