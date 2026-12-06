import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import type { ActivationTask } from "@/lib/activation/tasks";
import { requiredTaskProgress } from "@/lib/activation/tasks";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ActivationTasksPanelProps = {
  loading: boolean;
  unavailable: boolean;
  tasks: ActivationTask[];
  highlightedIds: ReadonlySet<string>;
  eligible?: boolean;
};

export function ActivationTasksPanel({
  loading,
  unavailable,
  tasks,
  highlightedIds,
  eligible = true,
}: ActivationTasksPanelProps) {
  const progress = requiredTaskProgress(tasks);
  const progressText = ACTIVATION_COPY.taskChecklist.progress
    .replace("{done}", String(progress.completed))
    .replace("{total}", String(progress.total));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{ACTIVATION_COPY.taskChecklist.title}</CardTitle>
        <CardDescription>{ACTIVATION_COPY.steps.tasks.body}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            {ACTIVATION_COPY.states.activating.body}
          </p>
        )}
        {unavailable && !loading && (
          <p className="text-sm text-muted-foreground">
            {ACTIVATION_COPY.taskChecklist.progressUnavailable}
          </p>
        )}
        {!unavailable && !loading && tasks.length > 0 && (
          <>
            <p className="text-sm font-medium">{progressText}</p>
            {!eligible && (
              <p className="text-sm text-muted-foreground">
                {ACTIVATION_COPY.taskChecklist.notEligible.replace(
                  "{item}",
                  ACTIVATION_COPY.taskChecklist.item.plot,
                )}
              </p>
            )}
            <ul className="space-y-3">
              {tasks.map((task) => {
                const highlighted = highlightedIds.has(task.id);
                return (
                  <li
                    key={task.id}
                    className={cn(
                      "rounded-lg border p-3 space-y-2",
                      highlighted && "border-destructive/60 bg-destructive/5",
                    )}
                  >
                    <div className="flex flex-wrap items-start gap-2 justify-between">
                      <div className="flex items-start gap-2 min-w-0">
                        {task.done ? (
                          <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium leading-snug">{task.title}</p>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            {task.description}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{task.done ? "Done" : "Not done"}</Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}