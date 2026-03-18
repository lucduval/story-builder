"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Copy, Pencil, Save, X, Loader2, User as UserIcon, Clock } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import PushToJiraButton from "./PushToJiraButton";
import ReactMarkdown from "react-markdown";
import { Id } from "../../convex/_generated/dataModel";

interface SubtaskMeta {
    assigneeId?: string;
    estimate?: string;
}

interface Story {
    heading: string;
    description: string;
    story_format: string;
    acceptance_criteria: string[];
    implementation_details: string;
    assigneeId?: string;
    implementationSubtask?: SubtaskMeta;

}

interface StoryCardProps {
    story: Story;
    projectId: Id<"projects">;
    onSave: (updatedStory: Story) => Promise<void>;
    users: any[];
}

export default function StoryCard({ story, projectId, onSave, users }: StoryCardProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Edit State
    const [editedHeading, setEditedHeading] = useState(story.heading);
    const [editedDescription, setEditedDescription] = useState(story.description);
    const [editedStoryFormat, setEditedStoryFormat] = useState(story.story_format);
    const [editedImplDetails, setEditedImplDetails] = useState(story.implementation_details);
    const [editedAC, setEditedAC] = useState(story.acceptance_criteria.join("\n"));

    // New Fields
    const [editedAssigneeId, setEditedAssigneeId] = useState(story.assigneeId || "");
    const [editedImplSubtask, setEditedImplSubtask] = useState<SubtaskMeta>(story.implementationSubtask || {});


    const handleSave = async () => {
        setIsSaving(true);
        try {
            const updated: Story = {
                heading: editedHeading,
                description: editedDescription,
                story_format: editedStoryFormat,
                implementation_details: editedImplDetails,
                // Split AC by newline and filter empty
                acceptance_criteria: editedAC.split("\n").map(s => s.trim()).filter(Boolean),
                assigneeId: editedAssigneeId || undefined,
                implementationSubtask: editedImplSubtask,

            };
            await onSave(updated);
            setIsEditing(false);
        } catch (error) {
            console.error("Failed to save story:", error);
            alert("Failed to save changes.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleCancel = () => {
        setEditedHeading(story.heading);
        setEditedDescription(story.description);
        setEditedStoryFormat(story.story_format);
        setEditedImplDetails(story.implementation_details);
        setEditedAC(story.acceptance_criteria.join("\n"));
        setEditedAssigneeId(story.assigneeId || "");
        setEditedImplSubtask(story.implementationSubtask || {});

        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <Card className="bg-white border-l-4 border-l-blue-500 shadow-md">
                <CardHeader>
                    <div className="space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="space-y-2 flex-1">
                                <Label>Story Heading</Label>
                                <Input
                                    value={editedHeading}
                                    onChange={e => setEditedHeading(e.target.value)}
                                    className="font-bold text-lg"
                                />
                            </div>
                            <div className="space-y-2 min-w-[300px]">
                                <Label className="flex items-center gap-2"><UserIcon className="w-4 h-4" /> Parent Story Assignee</Label>
                                <Select value={editedAssigneeId} onValueChange={setEditedAssigneeId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Unassigned" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unassigned">-- Unassigned --</SelectItem>
                                        {users.map(u => (
                                            <SelectItem key={u.accountId} value={u.accountId}>
                                                <div className="flex items-center gap-2">
                                                    <img src={u.avatarUrls?.['24x24']} className="w-5 h-5 rounded-full" />
                                                    {u.displayName}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Description (Overview)</Label>
                            <Textarea
                                value={editedDescription}
                                onChange={e => setEditedDescription(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label>Acceptance Criteria (One per line)</Label>
                        <Textarea
                            value={editedAC}
                            onChange={e => setEditedAC(e.target.value)}
                            className="min-h-[120px] font-mono text-sm"
                        />
                    </div>

                    <div className="space-y-2 p-4 bg-secondary/20 rounded-md">
                        <Label>User Story Format ("As a user...")</Label>
                        <Textarea
                            value={editedStoryFormat}
                            onChange={e => setEditedStoryFormat(e.target.value)}
                        />
                    </div>

                    {editedImplDetails && (
                        <>
                            <div className="space-y-2">
                                <Label>Implementation Details</Label>
                                <Textarea
                                    value={editedImplDetails}
                                    onChange={e => setEditedImplDetails(e.target.value)}
                                    className="min-h-[200px] font-mono text-sm"
                                />
                            </div>

                            <div className="space-y-4 pt-4 border-t">
                                <Label>Subtasks & Estimates</Label>
                                <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="text-gray-500 border-b">
                                            <th className="pb-2 font-semibold font-medium w-1/3">Subtask</th>
                                            <th className="pb-2 font-semibold font-medium w-1/3">Assignee</th>
                                            <th className="pb-2 font-semibold font-medium w-1/3">Estimate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="border-b last:border-0 hover:bg-gray-50/50">
                                            <td className="py-2 text-gray-700 font-medium">Implementation Details</td>
                                            <td className="py-2">
                                                <Select
                                                    value={editedImplSubtask.assigneeId || "unassigned"}
                                                    onValueChange={(val) => setEditedImplSubtask({ ...editedImplSubtask, assigneeId: val === "unassigned" ? undefined : val })}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Unassigned" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="unassigned">Unassigned</SelectItem>
                                                        {users.map(u => (
                                                            <SelectItem key={u.accountId} value={u.accountId}>
                                                                <div className="flex items-center gap-2">
                                                                    <img src={u.avatarUrls?.['24x24']} className="w-5 h-5 rounded-full" alt="" />
                                                                    {u.displayName}
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                            <td className="py-2">
                                                <Input
                                                    placeholder="e.g. 2h"
                                                    value={editedImplSubtask.estimate || ""}
                                                    onChange={(e) => setEditedImplSubtask({ ...editedImplSubtask, estimate: e.target.value })}
                                                />
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button variant="ghost" onClick={handleCancel} disabled={isSaving}>
                            <X className="w-4 h-4 mr-2" /> Cancel
                        </Button>
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Save Changes
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="bg-white border-l-4 border-l-primary/20 hover:border-l-primary/40 transition-colors shadow-sm">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg text-primary flex items-center gap-2">
                            {story.heading}
                            {(story as any).jiraKey && (
                                <a
                                    href={`https://your-domain.atlassian.net/browse/${(story as any).jiraKey}`} // TODO: Get domain from project
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-normal text-blue-500 hover:underline bg-blue-50 px-2 py-0.5 rounded"
                                >
                                    {(story as any).jiraKey}
                                </a>
                            )}
                        </CardTitle>
                        {story.description && (
                            <div className="text-sm text-gray-500 mt-1 prose prose-sm max-w-none">
                                <ReactMarkdown>{story.description}</ReactMarkdown>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                        </Button>
                        <PushToJiraButton
                            projectId={projectId}
                            story={story as any}
                            onPushSuccess={async (key, id) => {
                                const updated = { ...story, jiraKey: key, jiraId: id };
                                await onSave(updated);
                            }}
                        />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                    <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">Acceptance Criteria</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                        {story.acceptance_criteria?.map((ac: string, i: number) => (
                            <li key={i}>{ac}</li>
                        ))}
                    </ul>
                </div>

                <div className="bg-secondary/50 p-4 rounded-md">
                    <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">User Story</h4>
                    <p className="italic text-gray-800">{story.story_format}</p>
                </div>

                {story.implementation_details && (
                    <div>
                        <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">Implementation</h4>
                        <div className="text-sm text-gray-600 prose prose-sm prose-gray max-w-none">
                            <ReactMarkdown>{story.implementation_details}</ReactMarkdown>
                        </div>
                    </div>
                )}


            </CardContent>
        </Card>
    );
}
