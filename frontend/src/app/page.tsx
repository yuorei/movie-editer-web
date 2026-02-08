"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ProjectList } from "@/components/project/ProjectList";
import { ProjectCreateDialog } from "@/components/project/ProjectCreateDialog";
import { useProjectStore } from "@/stores/projectStore";
import { listProjects } from "@/lib/api/projects";
import { Plus, Film } from "lucide-react";

export default function HomePage() {
  const [showCreate, setShowCreate] = useState(false);
  const { projects, setProjects, loading, setLoading } = useProjectStore();

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await listProjects();
      setProjects(data || []);
    } catch (err) {
      console.error("Failed to load projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Film className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Movie Editor</h1>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" />
            新規プロジェクト
          </Button>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">
        <h2 className="text-lg font-semibold mb-6">プロジェクト一覧</h2>
        {loading ? (
          <div className="text-center text-muted-foreground py-16">読み込み中...</div>
        ) : (
          <ProjectList projects={projects} onDeleted={loadProjects} />
        )}
      </main>
      <ProjectCreateDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  );
}
