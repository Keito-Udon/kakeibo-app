import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

const INTERVAL_MS = 5000; // 017 research.md #4

type State<T> = { key: string; data?: T; error?: unknown };

// 画面を表示していて、アプリが前面の間は読み直す。key が変わったら、前の内容は出さない
export function useRefresh<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ key });
  const latest = useRef({ key, load });
  latest.current = { key, load };
  const sequence = useRef(0);
  const running = useRef(false);

  const reload = useCallback(async () => {
    const number = ++sequence.current;
    const { key: started, load: run } = latest.current;
    running.current = true;
    try {
      const data = await run();
      if (number === sequence.current) setState({ key: started, data });
    } catch (error) {
      // 一時的な失敗では、表示中の内容を残す
      if (number === sequence.current) {
        setState((s) => ({ key: started, data: s.key === started ? s.data : undefined, error }));
      }
    } finally {
      if (number === sequence.current) running.current = false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
      const timer = setInterval(() => {
        // 通信が遅い時に重ねて送らない
        if (!running.current && AppState.currentState === "active") void reload();
      }, INTERVAL_MS);
      return () => {
        clearInterval(timer);
        sequence.current++;
        running.current = false;
      };
    }, [key, reload]),
  );

  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    reload: () => void reload(),
    reset: () => setState({ key }),
  };
}
