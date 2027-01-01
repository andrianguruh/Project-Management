import { useCallback, useEffect, useMemo, useState } from 'react';

function reconcileOrder(saved: string[], currentIds: string[]): string[] {
  const currentSet = new Set(currentIds);
  const kept = saved.filter((id) => currentSet.has(id));
  const keptSet = new Set(kept);
  const added = currentIds.filter((id) => !keptSet.has(id));
  return [...kept, ...added];
}

export function useOrderedIds(storageKey: string, currentIds: string[]) {
  const fullKey = `pmd_order_${storageKey}_v1`;
  const idsSignature = currentIds.join('|');

  const [savedOrder, setSavedOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // ignore storage errors
    }
    return currentIds;
  });

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const orderedIds = useMemo(
    () => reconcileOrder(savedOrder, currentIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [savedOrder, idsSignature]
  );

  useEffect(() => {
    try {
      localStorage.setItem(fullKey, JSON.stringify(orderedIds));
    } catch {
      // ignore quota errors
    }
  }, [fullKey, orderedIds]);

  const moveId = useCallback(
    (fromId: string, toId: string) => {
      if (!fromId || !toId || fromId === toId) return;
      setSavedOrder((prev) => {
        const base = reconcileOrder(prev, currentIds);
        const fromIdx = base.indexOf(fromId);
        const toIdx = base.indexOf(toId);
        if (fromIdx === -1 || toIdx === -1) return base;
        const next = [...base];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idsSignature]
  );

  const getDragProps = useCallback(
    (id: string) => ({
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        setDraggingId(id);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
      },
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (overId !== id) setOverId(id);
      },
      onDragLeave: () => {
        if (overId === id) setOverId(null);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        const fromId = draggingId ?? e.dataTransfer.getData('text/plain');
        moveId(fromId, id);
        setDraggingId(null);
        setOverId(null);
      },
      onDragEnd: () => {
        setDraggingId(null);
        setOverId(null);
      },
    }),
    [draggingId, moveId, overId]
  );

  return { orderedIds, draggingId, overId, getDragProps };
}
