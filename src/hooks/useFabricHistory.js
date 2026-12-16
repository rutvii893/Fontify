import { useRef, useState, useCallback } from 'react';

export function useFabricHistory(canvasRef) {
  const historyRef = useRef([]);
  const indexRef = useRef(-1);
  const isRestoringRef = useRef(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncFlags = useCallback(() => {
    setCanUndo(indexRef.current > 0);
    setCanRedo(indexRef.current < historyRef.current.length - 1);
  }, []);

  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isRestoringRef.current) return;

    const json = JSON.stringify(canvas.toJSON());
    const nextHistory = historyRef.current.slice(0, indexRef.current + 1);
    if (nextHistory[nextHistory.length - 1] === json) return;

    nextHistory.push(json);
    if (nextHistory.length > 40) {
      nextHistory.shift();
    }
    historyRef.current = nextHistory;
    indexRef.current = nextHistory.length - 1;
    syncFlags();
  }, [canvasRef, syncFlags]);

  const undo = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || indexRef.current <= 0) return;

    isRestoringRef.current = true;
    indexRef.current -= 1;
    const json = historyRef.current[indexRef.current];
    await canvas.loadFromJSON(JSON.parse(json));
    canvas.renderAll();
    isRestoringRef.current = false;
    syncFlags();
  }, [canvasRef, syncFlags]);

  const redo = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || indexRef.current >= historyRef.current.length - 1) return;

    isRestoringRef.current = true;
    indexRef.current += 1;
    const json = historyRef.current[indexRef.current];
    await canvas.loadFromJSON(JSON.parse(json));
    canvas.renderAll();
    isRestoringRef.current = false;
    syncFlags();
  }, [canvasRef, syncFlags]);

  const resetHistory = useCallback(() => {
    historyRef.current = [];
    indexRef.current = -1;
    syncFlags();
  }, [syncFlags]);

  return { saveSnapshot, undo, redo, canUndo, canRedo, resetHistory };
}
