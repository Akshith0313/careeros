import {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  demoState,
  restoreState,
  storageKey,
  type StudentState,
} from "../domain/model";
import { transition, type Command } from "../domain/transitions";

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;
export function createStudentStore(storage?: Storage, initial?: StudentState) {
  let state = initial ?? demoState();
  const listeners = new Set<() => void>();
  try {
    if (storage && !initial) state = restoreState(storage.getItem(storageKey));
  } catch {
    // Continue with an in-memory workspace when storage is blocked.
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return state;
    },
    dispatch(command: Command) {
      const result = transition(state, command);
      if (result.state === state) return result;
      state = result.state;
      let message = result.message;
      try {
        storage?.setItem(storageKey, JSON.stringify(state));
      } catch {
        message += " Changes will last for this session only.";
      }
      listeners.forEach((listener) => listener());
      return { ...result, message };
    },
  };
}
type StudentStore = ReturnType<typeof createStudentStore>;
const Context = createContext<StudentStore | null>(null);
function localStorageIfAllowed() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
export function StudentProvider({
  children,
  store,
}: {
  children: ReactNode;
  store?: StudentStore;
}) {
  const [instance] = useState(
    () => store ?? createStudentStore(localStorageIfAllowed()),
  );
  return <Context.Provider value={instance}>{children}</Context.Provider>;
}
export function useStudent() {
  const store = useContext(Context);
  if (!store) throw new Error("StudentProvider is required.");
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return useMemo(() => [state, store.dispatch] as const, [state, store]);
}
