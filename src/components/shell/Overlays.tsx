'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

interface QuickAddDefaults {
  spaceId?: string;
  status?: import('@/lib/types').Status;
  assigneeId?: string | null;
}

interface Overlays {
  taskId: string | null;
  openTask: (id: string) => void;
  closeTask: () => void;
  quickAdd: QuickAddDefaults | null;
  openQuickAdd: (defaults?: QuickAddDefaults) => void;
  closeQuickAdd: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  newSpaceOpen: boolean;
  setNewSpaceOpen: (open: boolean) => void;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
}

const Ctx = createContext<Overlays | null>(null);

function readTaskParam() {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('task');
}

export function OverlaysProvider({ children }: { children: React.ReactNode }) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [quickAdd, setQuickAdd] = useState<QuickAddDefaults | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newSpaceOpen, setNewSpaceOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const closing = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, readable only after hydration
    setTaskId(readTaskParam());
    const onPop = () => {
      closing.current = false;
      setTaskId(readTaskParam());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openTask = useCallback((id: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('task', id);
    window.history.pushState({ panel: true }, '', url);
    setTaskId(id);
  }, []);

  const closeTask = useCallback(() => {
    // history.back() is async. A second call before it lands would leave the page.
    if (closing.current) return;
    if (window.history.state?.panel) {
      closing.current = true;
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete('task');
      window.history.replaceState(null, '', url);
      setTaskId(null);
    }
  }, []);

  const value = useMemo<Overlays>(
    () => ({
      taskId,
      openTask,
      closeTask,
      quickAdd,
      openQuickAdd: (d = {}) => setQuickAdd(d),
      closeQuickAdd: () => setQuickAdd(null),
      paletteOpen,
      setPaletteOpen,
      newSpaceOpen,
      setNewSpaceOpen,
      moreOpen,
      setMoreOpen,
    }),
    [taskId, openTask, closeTask, quickAdd, paletteOpen, newSpaceOpen, moreOpen],
  );

  // Global shortcuts: C = new task, Cmd/Ctrl+K = command palette, / = search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'c') {
        e.preventDefault();
        setQuickAdd({});
      } else if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOverlays() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useOverlays must be used inside <OverlaysProvider>');
  return ctx;
}
