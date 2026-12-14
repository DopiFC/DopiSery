import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ToolId } from '../types';
import {
  RouteMeta,
  getRouteBySubPath,
  getRouteByToolId,
  normalizeRoutePath,
} from './routes';

const RAW_BASE = import.meta.env?.BASE_URL || '/DopiSery/';
export const BASE_PATH = RAW_BASE.replace(/\/+$/, ''); // '/DopiSery'

function extractSubPathFromLocation(): string {
  if (typeof window === 'undefined') return '/';

  // Handle GitHub Pages 404.html SPA redirect format if present (?p=/pdftoword)
  const params = new URLSearchParams(window.location.search);
  const redirectedPath = params.get('p');
  if (redirectedPath) {
    const cleanRedirect = normalizeRoutePath(redirectedPath);
    const fullTarget = `${BASE_PATH}${cleanRedirect === '/' ? '/' : cleanRedirect}`;
    window.history.replaceState(null, '', fullTarget + window.location.hash);
    return cleanRedirect;
  }

  const pathname = window.location.pathname;
  if (pathname === BASE_PATH || pathname === `${BASE_PATH}/`) {
    return '/';
  }
  if (pathname.startsWith(`${BASE_PATH}/`)) {
    return normalizeRoutePath(pathname.slice(BASE_PATH.length));
  }
  // Fallback if opened outside base path
  return normalizeRoutePath(pathname);
}

export function buildFullHref(subPath: string): string {
  const normalized = normalizeRoutePath(subPath);
  if (normalized === '/') {
    return `${BASE_PATH}/`;
  }
  return `${BASE_PATH}${normalized}`;
}

interface RouterContextValue {
  subPath: string;
  currentRoute: RouteMeta | null; // null indicates 404 Not Found
  currentTool: ToolId;
  navigate: (target: string | ToolId) => void;
  getHref: (target: string | ToolId) => string;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [subPath, setSubPath] = useState<string>(() => extractSubPathFromLocation());

  useEffect(() => {
    const handlePopState = () => {
      setSubPath(extractSubPathFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const currentRoute = getRouteBySubPath(subPath);
  const currentTool: ToolId = currentRoute ? currentRoute.toolId : 'home';

  // Keep document title & description synchronized with the active route
  useEffect(() => {
    if (currentRoute) {
      document.title = currentRoute.title;
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute('content', currentRoute.description);
      }
    } else {
      document.title = 'Không tìm thấy trang | DopiSery';
    }
  }, [currentRoute]);

  const getHref = useCallback((target: string | ToolId): string => {
    if (target.startsWith('/')) {
      return buildFullHref(target);
    }
    const route = getRouteByToolId(target as ToolId);
    return buildFullHref(route.path);
  }, []);

  const navigate = useCallback((target: string | ToolId) => {
    let targetSubPath: string;
    if (target.startsWith('/')) {
      targetSubPath = normalizeRoutePath(target);
    } else {
      targetSubPath = getRouteByToolId(target as ToolId).path;
    }

    const fullHref = buildFullHref(targetSubPath);
    if (window.location.pathname !== fullHref) {
      window.history.pushState(null, '', fullHref);
    }
    setSubPath(targetSubPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <RouterContext.Provider
      value={{
        subPath,
        currentRoute,
        currentTool,
        navigate,
        getHref,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within a RouterProvider');
  }
  return ctx;
}

interface AppLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string | ToolId;
  onNavigate?: () => void;
}

export const AppLink: React.FC<AppLinkProps> = ({
  to,
  onClick,
  onNavigate,
  children,
  ...rest
}) => {
  const { navigate, getHref } = useRouter();
  const href = getHref(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    // Allow Ctrl+click / Cmd+click / Shift+click / middle-click to open native browser tab
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    navigate(to);
    onNavigate?.();
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
