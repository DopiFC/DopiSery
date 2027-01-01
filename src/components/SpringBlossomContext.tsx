import React, { createContext, useContext, useEffect, useState } from 'react';

export type SpringFxLevel = 'off' | 'low' | 'medium' | 'high';

export const SPRING_FX_STORAGE_KEY = 'dopisery_spring_fx_level_v1';

export const SPRING_FX_OPTIONS: Array<{
  id: SpringFxLevel;
  label: string;
  description: string;
}> = [
  { id: 'off', label: 'Tắt', description: 'Tắt hiệu ứng hoa lá rơi' },
  { id: 'low', label: 'Ít', description: 'Hoa lá xuân rơi nhẹ nhàng' },
  { id: 'medium', label: 'Vừa', description: 'Mật độ cân bằng, dịu mắt' },
  { id: 'high', label: 'Nhiều', description: 'Mưa hoa mai, hoa đào rực rỡ' },
];

interface SpringBlossomContextValue {
  level: SpringFxLevel;
  setLevel: (next: SpringFxLevel) => void;
}

const SpringBlossomContext = createContext<SpringBlossomContextValue | null>(null);

function readStoredLevel(): SpringFxLevel {
  if (typeof window === 'undefined' || !window.localStorage) return 'medium';
  try {
    const raw = window.localStorage.getItem(SPRING_FX_STORAGE_KEY);
    if (raw === 'off' || raw === 'low' || raw === 'medium' || raw === 'high') {
      return raw;
    }
  } catch {
    // Fallback to default
  }
  return 'medium';
}

export const SpringBlossomProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [level, setLevelState] = useState<SpringFxLevel>(() => readStoredLevel());

  const setLevel = (next: SpringFxLevel) => {
    setLevelState(next);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(SPRING_FX_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    }
  };

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === SPRING_FX_STORAGE_KEY &&
        (e.newValue === 'off' ||
          e.newValue === 'low' ||
          e.newValue === 'medium' ||
          e.newValue === 'high')
      ) {
        setLevelState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <SpringBlossomContext.Provider value={{ level, setLevel }}>
      {children}
    </SpringBlossomContext.Provider>
  );
};

export function useSpringBlossom(): SpringBlossomContextValue {
  const ctx = useContext(SpringBlossomContext);
  if (!ctx) {
    throw new Error('useSpringBlossom must be used inside SpringBlossomProvider');
  }
  return ctx;
}
