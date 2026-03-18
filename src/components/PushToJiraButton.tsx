"use client";

import { useAction, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Button } from "./ui/button";
import { useState } from "react";
import { ArrowUpRight, Check, Loader2, AlertCircle } from "lucide-react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

export default function PushToJiraButton({
    projectId,
    story,
    disabled = false,
    onPushSuccess
}: {
    projectId: Id<"projects">;
    story: Record<string, unknown>;
    disabled?: boolean;
    onPushSuccess?: (jiraKey: string, jiraId: string) => void;
}) {
    const pushStory = useAction(api.jira.pushStory);
    // Fetch project to get Jira config
    // Note: In a real app with strict security, we wouldn't fetch the token to the client if usage wasn't needed,
    // but here the Settings page already sends it to client.
    // If we wanted to avoid this, we'd need to fix the circular dependency in backend using 'require' or 'internal'.
    // For now, this is consistent with the current architecture.
    const project: any = useQuery(api.projects.get, { id: projectId }); // eslint-disable-line @typescript-eslint/no-explicit-any

    const [status, setStatus] = useState<"idle" | "pushing" | "success" | "error">("idle");
    const [errorMsg, setErrorMsg] = useState("");

    const handlePush = async () => {
        if (!project?.jiraConfig) {
            setStatus("error");
            setErrorMsg("Jira not configured via Settings");
            return;
        }

        setStatus("pushing");
        setErrorMsg("");
        try {
            const result = await pushStory({
                story: {
                    ...story as any,
                    jiraKey: (story as any).jiraKey,
                    jiraId: (story as any).jiraId
                },
                jiraDomain: project.jiraConfig.domain,
                jiraEmail: project.jiraConfig.email,
                jiraProjectKey: project.jiraConfig.projectKey,
                jiraApiToken: project.jiraConfig.apiToken,
                jiraAcFieldId: project.jiraConfig.acceptanceCriteriaFieldId,
                jiraSubtaskIssueTypeId: project.jiraConfig.subtaskIssueTypeId
            });

            setStatus("success");
            setTimeout(() => setStatus("idle"), 5000);

            if (onPushSuccess && result.parent) {
                onPushSuccess(result.parent.key, result.parent.id);
            }
        } catch (err: unknown) {
            console.error("Jira push error:", err);
            setStatus("error");
            setErrorMsg(err instanceof Error ? err.message : "Failed to push");
        }
    };

    if (status === "success") {
        return (
            <Button size="sm" variant="outline" className="text-green-600 border-green-200 bg-green-50 pointer-events-none">
                <Check className="mr-2 h-4 w-4" /> Pushed to Jira
            </Button>
        );
    }

    if (status === "error") {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="sm" variant="destructive" onClick={handlePush}>
                            <AlertCircle className="mr-2 h-4 w-4" /> Retry
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{errorMsg}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }

    const isReady = project?.jiraConfig !== undefined;

    return (
        <Button
            size="sm"
            variant="outline"
            className="text-blue-600 border-blue-200 hover:bg-blue-50"
            onClick={handlePush}
            disabled={status === "pushing" || disabled || !isReady}
            title={!isReady ? "Configure Jira in Settings first" : ""}
        >
            {status === "pushing" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <ArrowUpRight className="mr-2 h-4 w-4" />
            )}
            Push to Jira
        </Button>
    );
}
