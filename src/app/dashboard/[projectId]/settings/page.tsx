"use client";

import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { use, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Assuming shadcn select exists or I might have to add it. 
// If select doesn't exist, I'll check package.json. Yes, @radix-ui/react-select is there.
// But components/ui/select.tsx might need to be imported.

export default function SettingsPage({
    params,
}: {
    params: Promise<{ projectId: string }>;
}) {
    const unwrappedParams = use(params);
    const projectId = unwrappedParams.projectId as Id<"projects">;
    const project = useQuery(api.projects.get, { id: projectId });
    const updateProject = useMutation(api.projects.update);
    const getMetadata = useAction(api.jira.getProjectMetadata);
    const getFields = useAction(api.jira.getFields);

    const [domain, setDomain] = useState("");
    const [projectKey, setProjectKey] = useState("");
    const [email, setEmail] = useState("");
    const [apiToken, setApiToken] = useState("");
    const [acFieldId, setAcFieldId] = useState("");
    const [subtaskTypeId, setSubtaskTypeId] = useState("");
    const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error" | "loading_meta" | "loading_fields">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [issueTypes, setIssueTypes] = useState<any[]>([]);
    const [fields, setFields] = useState<any[]>([]);

    // Load initial values
    useEffect(() => {
        if (project?.jiraConfig) {
            setDomain(project.jiraConfig.domain);
            setProjectKey(project.jiraConfig.projectKey);
            setEmail(project.jiraConfig.email);
            setApiToken(project.jiraConfig.apiToken);
            setAcFieldId(project.jiraConfig.acceptanceCriteriaFieldId || "");
            setSubtaskTypeId(project.jiraConfig.subtaskIssueTypeId || "");
        }
    }, [project]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect

    if (!project) return <div>Loading...</div>;

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus("saving");
        setErrorMessage("");

        try {
            await updateProject({
                id: projectId,
                jiraConfig: {
                    domain,
                    projectKey,
                    email,
                    apiToken,
                    acceptanceCriteriaFieldId: acFieldId || undefined,
                    subtaskIssueTypeId: subtaskTypeId || undefined,
                },
            });
            setStatus("saved");
            setTimeout(() => setStatus("idle"), 3000);
        } catch (err) {
            console.error(err);
            setStatus("error");
            setErrorMessage("Failed to save settings.");
        }
    };

    const handleLoadMetadata = async () => {
        if (!domain || !projectKey || !email || !apiToken) {
            setErrorMessage("Please fill in all Jira credentials first.");
            setStatus("error");
            return;
        }

        setStatus("loading_meta");
        setErrorMessage("");

        try {
            const data = await getMetadata({
                jiraDomain: domain,
                jiraProjectKey: projectKey,
                jiraEmail: email,
                jiraApiToken: apiToken
            });
            setIssueTypes(data.issueTypes);
            setStatus("idle");
        } catch (err: unknown) {
            console.error(err);
            setStatus("error");
            setErrorMessage(err instanceof Error ? err.message : "Failed to load metadata");
        }
    }


    const handleLoadFields = async () => {
        if (!domain || !email || !apiToken) {
            setErrorMessage("Please fill in Domain, Email and API Token first.");
            setStatus("error");
            return;
        }

        setStatus("loading_fields");
        setErrorMessage("");

        try {
            const data = await getFields({
                jiraDomain: domain,
                jiraEmail: email,
                jiraApiToken: apiToken
            });
            // Filter for relevant fields to keep list manageable, or just show all custom fields?
            // Let's show all but sort by name.
            // Actually, AC is key, so maybe filter if list is huge, but typically it's < 1000.
            // Let's just sort.
            const sorted = data.sort((a: any, b: any) => a.name.localeCompare(b.name));
            setFields(sorted);
            setStatus("idle");
        } catch (err: unknown) {
            console.error(err);
            setStatus("error");
            setErrorMessage(err instanceof Error ? err.message : "Failed to load fields");
        }
    };

    return (
        <div className="max-w-2xl">
            <h2 className="text-2xl font-bold mb-6">Project Settings</h2>

            <div className="space-y-8">
                <section className="bg-white p-6 rounded-lg border">
                    <h3 className="text-lg font-semibold mb-4">Jira Integration</h3>
                    <p className="text-sm text-gray-500 mb-6">
                        Configure your Atlassian Jira connection to push stories directly to your board.
                    </p>

                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="domain">Jira Domain</Label>
                            <Input
                                id="domain"
                                placeholder="your-company.atlassian.net"
                                value={domain}
                                onChange={(e) => setDomain(e.target.value)}
                            />
                            <p className="text-xs text-gray-400">The domain of your Jira Cloud instance.</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="projectKey">Project Key</Label>
                            <Input
                                id="projectKey"
                                placeholder="PROJ"
                                value={projectKey}
                                onChange={(e) => setProjectKey(e.target.value)}
                            />
                            <p className="text-xs text-gray-400">The key of the Jira project (e.g., usually the prefix of your issue numbers).</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="email">Atlassian Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="apiToken">API Token</Label>
                            <Input
                                id="apiToken"
                                type="password"
                                placeholder="• • • • • • • •"
                                value={apiToken}
                                onChange={(e) => setApiToken(e.target.value)}
                            />
                            <p className="text-xs text-gray-400">
                                Create a token at <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" className="underline text-blue-500">Atlassian Security</a>
                            </p>
                        </div>

                        <div className="grid gap-2 pt-4 border-t">
                            <div className="flex justify-between items-center">
                                <Label htmlFor="acFieldId">Acceptance Criteria Field (Optional)</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleLoadFields}
                                    disabled={status === "loading_fields"}
                                >
                                    {status === "loading_fields" ? "Loading..." : "Load Fields"}
                                </Button>
                            </div>

                            {fields.length > 0 ? (
                                <Select value={acFieldId} onValueChange={(val) => setAcFieldId(val === "none" ? "" : val)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select AC Field" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px]">
                                        <SelectItem value="none">-- None --</SelectItem>
                                        {fields.map((field) => (
                                            <SelectItem key={field.id} value={field.id}>
                                                {field.name} ({field.id})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <Input
                                    id="acFieldId"
                                    value={acFieldId}
                                    onChange={(e) => setAcFieldId(e.target.value)}
                                    placeholder="e.g. customfield_10034"
                                />
                            )}
                            <p className="text-xs text-gray-400">
                                If provided, Acceptance Criteria will be put into this field. Otherwise, appended to Description.
                            </p>
                        </div>

                        <div className="grid gap-2 pt-4 border-t">
                            <div className="flex justify-between items-center">
                                <Label htmlFor="subtask">Subtask Issue Type</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleLoadMetadata}
                                    disabled={status === "loading_meta"}
                                >
                                    {status === "loading_meta" ? "Loading..." : "Load Issue Types"}
                                </Button>
                            </div>

                            {issueTypes.length > 0 ? (
                                <Select value={subtaskTypeId} onValueChange={setSubtaskTypeId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Subtask Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {issueTypes.map((type) => (
                                            <SelectItem key={type.id} value={type.id}>
                                                {type.name} {type.subtask ? "(Subtask)" : ""}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <Input
                                    id="subtask"
                                    value={subtaskTypeId}
                                    onChange={(e) => setSubtaskTypeId(e.target.value)}
                                    placeholder="Enter Issue Type ID manually or click Load"
                                />
                            )}
                            <p className="text-xs text-gray-400">
                                Select the Issue Type to use for subtasks (e.g., "Sub-task").
                            </p>
                        </div>

                        <div className="pt-4 flex items-center gap-4">
                            <Button type="submit" disabled={status === "saving"}>
                                {status === "saving" ? "Saving..." : "Save Configuration"}
                            </Button>
                            {status === "saved" && <span className="text-green-600 text-sm">Saved successfully!</span>}
                            {status === "error" && <span className="text-red-500 text-sm">{errorMessage}</span>}
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
}
