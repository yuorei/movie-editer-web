"use client";

import { useEffect, useRef } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { autosaveProject } from "@/lib/api/projects";

export function useAutosave() {
  const currentProject = useProjectStore((s) => s.currentProject);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>("");

  useEffect(() => {
    if (!currentProject) return;

    const serialized = JSON.stringify(currentProject);
    if (serialized === lastSavedRef.current) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      autosaveProject(currentProject.id, currentProject)
        .then(() => {
          lastSavedRef.current = serialized;
        })
        .catch(console.error);
    }, 3000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentProject]);
}
