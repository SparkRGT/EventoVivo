import { useEffect, useState } from 'react';

export const ROUTE_CHANGED_EVENT = 'eventovivo:route-changed';

function currentPathname(): string {
  return typeof window === 'undefined' ? '/' : window.location.pathname;
}

export function navigate(path: string): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  window.dispatchEvent(new Event(ROUTE_CHANGED_EVENT));
}

export function usePathname(): string {
  const [pathname, setPathname] = useState(currentPathname);

  useEffect(() => {
    const sync = () => setPathname(currentPathname());
    window.addEventListener('popstate', sync);
    window.addEventListener(ROUTE_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(ROUTE_CHANGED_EVENT, sync);
    };
  }, []);

  return pathname;
}
