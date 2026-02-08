"use client";

import { Project } from "@/types/project";
import { useRouter } from "next/navigation";
import { deleteProject } from "@/lib/api/projects";
import { Button } from "@/components/ui/button";
import { Film, Trash2 } from "lucide-react";

interface Props {
  projects: Project[];
  onDeleted: () => void;
}

export function ProjectList({ projects, onDeleted }: Props) {
  const router = useRouter();

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("このプロジェクトを削除しますか？")) return;
    try {
      await deleteProject(id);
      onDeleted();
    } catch (err) {
      console.error("Failed to delete project:", err);
    }
  };

  if (projects.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-16">
        <Film className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg">プロジェクトがありません</p>
        <p className="text-sm mt-2">新規プロジェクトを作成して始めましょう</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {projects.map((project) => (
        <div
          key={project.id}
          className="border border-border rounded-lg p-4 hover:bg-accent/50 cursor-pointer transition-colors group"
          onClick={() => router.push(`/editor/${project.id}`)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{project.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {project.settings.resolution.width}x{project.settings.resolution.height} /{" "}
                {project.settings.fps}fps
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(project.updated_at).toLocaleString("ja-JP")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="opacity-0 group-hover:opacity-100"
              onClick={(e) => handleDelete(e, project.id)}
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
