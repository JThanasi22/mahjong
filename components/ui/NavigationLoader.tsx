"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PageLoader } from "./PageLoader";

type NavigationLoadingContextValue = {
  startNavigation: () => void;
};

const NavigationLoadingContext =
  createContext<NavigationLoadingContextValue | null>(null);

export function useNavigationLoading() {
  const ctx = useContext(NavigationLoadingContext);
  return ctx ?? { startNavigation: () => {} };
}

function isInternalNavHref(href: string, origin: string): boolean {
  if (!href || href.startsWith("#") || href.startsWith("mailto:")) {
    return false;
  }
  if (href.startsWith("http")) {
    try {
      return new URL(href).origin === origin;
    } catch {
      return false;
    }
  }
  return href.startsWith("/");
}

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  return path.replace(/\/$/, "") || "/";
}

function NavigationLoaderInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const routeKeyRef = useRef(routeKey);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (showTimer.current) clearTimeout(showTimer.current);
    hideTimer.current = null;
    showTimer.current = null;
  }, []);

  const startNavigation = useCallback(() => {
    clearTimers();
    showTimer.current = setTimeout(() => setActive(true), 80);
  }, [clearTimers]);

  const finishNavigation = useCallback(() => {
    clearTimers();
    hideTimer.current = setTimeout(() => setActive(false), 220);
  }, [clearTimers]);

  useEffect(() => {
    if (routeKeyRef.current !== routeKey) {
      routeKeyRef.current = routeKey;
      finishNavigation();
    }
  }, [routeKey, finishNavigation]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || !isInternalNavHref(href, window.location.origin)) return;
      const current = normalizePath(
        `${window.location.pathname}${window.location.search}`
      );
      let next = href;
      try {
        const url = new URL(href, window.location.origin);
        next = url.pathname + url.search;
      } catch {
        return;
      }
      if (normalizePath(next) !== normalizePath(current)) {
        startNavigation();
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [startNavigation]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return (
    <NavigationLoadingContext.Provider value={{ startNavigation }}>
      <div
        className={`nav-progress ${active ? "nav-progress-active" : ""}`}
        aria-hidden="true"
      />
      {active && (
        <div className="nav-loader-overlay">
          <PageLoader />
        </div>
      )}
      {children}
    </NavigationLoadingContext.Provider>
  );
}

export function NavigationLoader({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <NavigationLoaderInner>{children}</NavigationLoaderInner>
    </Suspense>
  );
}
