import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

interface OverlayEntry {
  id: string;
  node: React.ReactNode;
  onBackPress?: () => boolean | void;
}

interface OverlayPortalContextValue {
  mount: (id: string, node: React.ReactNode, onBackPress?: () => boolean | void) => void;
  unmount: (id: string) => void;
}

const OverlayPortalContext = createContext<OverlayPortalContextValue | null>(null);

let globalOverlayCounter = 0;

export function OverlayPortalProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<OverlayEntry[]>([]);
  const entriesRef = useRef<OverlayEntry[]>([]);
  entriesRef.current = entries;

  const mount = useCallback(
    (id: string, node: React.ReactNode, onBackPress?: () => boolean | void) => {
      setEntries((prev) => {
        const idx = prev.findIndex((e) => e.id === id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { id, node, onBackPress };
          return next;
        }
        return [...prev, { id, node, onBackPress }];
      });
    },
    []
  );

  const unmount = useCallback((id: string) => {
    setEntries((prev) => {
      if (!prev.some((e) => e.id === id)) return prev;
      return prev.filter((e) => e.id !== id);
    });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const stack = entriesRef.current;
      if (stack.length === 0) return false;
      const top = stack[stack.length - 1];
      if (top.onBackPress) {
        top.onBackPress();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  const ctx = useMemo<OverlayPortalContextValue>(() => ({ mount, unmount }), [mount, unmount]);

  return (
    <OverlayPortalContext.Provider value={ctx}>
      <View style={styles.root}>
        {children}
        {entries.length > 0 && (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {entries.map((entry) => (
              <View
                key={entry.id}
                style={StyleSheet.absoluteFill}
                pointerEvents="box-none"
              >
                {entry.node}
              </View>
            ))}
          </View>
        )}
      </View>
    </OverlayPortalContext.Provider>
  );
}

export function OverlayHost({
  active,
  onBackPress,
  children,
}: {
  active: boolean;
  onBackPress?: () => boolean | void;
  children: React.ReactNode;
}) {
  const ctx = useContext(OverlayPortalContext);
  const idRef = useRef<string>('');
  if (!idRef.current) {
    globalOverlayCounter += 1;
    idRef.current = `overlay_${globalOverlayCounter}`;
  }

  const backRef = useRef(onBackPress);
  backRef.current = onBackPress;

  useEffect(() => {
    if (!ctx) return;
    if (active) {
      ctx.mount(idRef.current, children, () => backRef.current?.());
    } else {
      ctx.unmount(idRef.current);
    }
  }, [active, children, ctx]);

  useEffect(() => {
    if (!ctx) return;
    const id = idRef.current;
    return () => {
      ctx.unmount(id);
    };
  }, [ctx]);

  return null;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
});
