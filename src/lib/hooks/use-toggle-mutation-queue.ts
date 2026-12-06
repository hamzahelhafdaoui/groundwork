"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Queued toggle mutations inspired by Bluesky's useToggleMutationQueue.
 * Rapid presses settle on the last desired state; intermediate aborted
 * toggles are ignored without rolling back a newer intention.
 */
type Task<TServerState> = {
  isOn: boolean;
  resolve: (serverState: TServerState) => void;
  reject: (e: unknown) => void;
};

type TaskQueue<TServerState> = {
  activeTask: Task<TServerState> | null;
  queuedTask: Task<TServerState> | null;
};

function abortError() {
  const e = new Error("Aborted");
  e.name = "AbortError";
  return e;
}

export function useToggleMutationQueue<TServerState>({
  initialState,
  runMutation,
  onSuccess,
}: {
  initialState: TServerState;
  runMutation: (
    prevState: TServerState,
    nextIsOn: boolean,
  ) => Promise<TServerState>;
  onSuccess: (finalState: TServerState) => void;
}) {
  const [queue] = useState<TaskQueue<TServerState>>({
    activeTask: null,
    queuedTask: null,
  });

  async function processQueue() {
    if (queue.activeTask) return;
    let confirmedState: TServerState = initialState;
    try {
      while (queue.queuedTask) {
        const prevTask = queue.activeTask;
        const nextTask = queue.queuedTask;
        queue.activeTask = nextTask;
        queue.queuedTask = null;
        if (prevTask?.isOn === nextTask.isOn) {
          prevTask.reject(abortError());
          continue;
        }
        try {
          confirmedState = await runMutation(confirmedState, nextTask.isOn);
          nextTask.resolve(confirmedState);
        } catch (e) {
          nextTask.reject(e);
        }
      }
    } finally {
      onSuccess(confirmedState);
      queue.activeTask = null;
      queue.queuedTask = null;
    }
  }

  function queueToggle(isOn: boolean): Promise<TServerState> {
    return new Promise((resolve, reject) => {
      if (queue.queuedTask) {
        queue.queuedTask.reject(abortError());
      }
      queue.queuedTask = { isOn, resolve, reject };
      void processQueue();
    });
  }

  const queueToggleRef = useRef(queueToggle);
  useEffect(() => {
    queueToggleRef.current = queueToggle;
  });

  return useCallback((isOn: boolean): Promise<TServerState> => {
    return queueToggleRef.current(isOn);
  }, []);
}
