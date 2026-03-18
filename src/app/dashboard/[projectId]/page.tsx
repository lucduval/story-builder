
"use client";

import { useState } from "react";
import { useQuery, useAction, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { use } from "react";
import StoryCard from "@/components/StoryCard";

export default function StoriesPage({
    params,
}: {
    params: Promise<{ projectId: string }>;
}) {
    const unwrappedParams = use(params);
    const projectId = unwrappedParams.projectId as Id<"projects">;
    const project = useQuery(api.projects.get, { id: projectId });
    const generations = useQuery(api.generations.list, { projectId });
    const generateStories = useAction(api.actions.generateStories);
    const updateGeneration = useMutation(api.generations.update);
    const getUsers = useAction(api.jira.getUsers);

    const [isGenerating, setIsGenerating] = useState(false);
    const [context, setContext] = useState("");
    const [users, setUsers] = useState<any[]>([]);

    // Fetch users when project is loaded
    const [usersLoaded, setUsersLoaded] = useState(false);
    if (project?.jiraConfig && !usersLoaded) {
        setUsersLoaded(true);
        getUsers({
            jiraDomain: project.jiraConfig.domain,
            jiraEmail: project.jiraConfig.email,
            jiraApiToken: project.jiraConfig.apiToken,
            projectKey: project.jiraConfig.projectKey
        }).then(setUsers).catch(console.error);
    }

    const [isOpen, setIsOpen] = useState(false);
    const [prompt, setPrompt] = useState("");
    const [specificContext, setSpecificContext] = useState("");
    const [type, setType] = useState<"story" | "feature">("story");
    const [model, setModel] = useState("gemini-2.0-flash");
    const [includeImplementation, setIncludeImplementation] = useState(true);


    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsGenerating(true);
        try {
            await generateStories({ projectId, prompt, specificContext, type, model, includeImplementation });
            setIsOpen(false);
            setPrompt("");
            setSpecificContext("");
            setIncludeImplementation(true);
        } catch (err) {
            console.error(err);
            alert("Failed to generate. Check your Google API Key.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleUpdateStory = async (generationId: Id<"generations">, allStories: any[], storyIndex: number, updatedStory: any) => {
        const newStories = [...allStories];
        newStories[storyIndex] = updatedStory;

        // We assume the output_json structure is { stories: [...] }
        // We need to fetch the original generation object to get the full output_json if there are other fields,
        // but typically output_json IS the list wrapper.
        // Based on previous code: output_json?.stories?.map...
        // So we construct a new object with the updated stories list.

        // Find the generation (we have it in scope in the map, but need the full object)
        const gen = generations?.find(g => g._id === generationId);
        if (!gen) return;

        const newOutputJson = {
            ...gen.output_json,
            stories: newStories
        };

        await updateGeneration({
            id: generationId,
            output_json: newOutputJson
        });
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-xl font-semibold mb-1">Stories & Features</h2>
                    <p className="text-sm text-gray-500">Generate and manage your Jira stories.</p>
                </div>

                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-tertiary text-primary hover:bg-tertiary/80 font-semibold">
                            <Sparkles className="mr-2 h-4 w-4" />
                            Generate New
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-xl">
                        <DialogHeader>
                            <DialogTitle>Generate Jira Stories</DialogTitle>
                            <DialogDescription>
                                Describe the feature or story you want to build. Context from your library will be automatically included.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleGenerate} className="space-y-4 py-2">
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant={type === "story" ? "default" : "outline"}
                                        onClick={() => setType("story")}
                                        size="sm"
                                    >
                                        Single Story
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={type === "feature" ? "default" : "outline"}
                                        onClick={() => setType("feature")}
                                        size="sm"
                                    >
                                        Feature (Multi-story)
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Model</Label>
                                <Select value={model} onValueChange={setModel}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select model" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash (Fast & Efficient)</SelectItem>
                                        <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro (Best for complex logic)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div>
                                    <Label htmlFor="includeImplementation" className="font-medium">Include Implementation Details</Label>
                                    <p className="text-xs text-gray-500 mt-0.5">Generate a technical subtask with implementation guidance</p>
                                </div>
                                <button
                                    id="includeImplementation"
                                    type="button"
                                    role="switch"
                                    aria-checked={includeImplementation}
                                    onClick={() => setIncludeImplementation(!includeImplementation)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${includeImplementation ? "bg-primary" : "bg-input"}`}
                                >
                                    <span className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform ${includeImplementation ? "translate-x-5" : "translate-x-0"}`} />
                                </button>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="prompt">Prompt</Label>
                                <Textarea
                                    id="prompt"
                                    placeholder={type === "story" ? "As a user, I want to login via Google..." : "Build a case management system..."}
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    className="min-h-[150px]"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="specificContext">Specific Context (Optional)</Label>
                                <Textarea
                                    id="specificContext"
                                    placeholder="Add any specific context for this story (e.g., 'Use the blue button style' or 'Reference the user schema'). This will not be saved to your project context."
                                    value={specificContext}
                                    onChange={(e) => setSpecificContext(e.target.value)}
                                    className="min-h-[100px]"
                                />
                            </div>
                            <DialogFooter>
                                <Button type="submit" disabled={isGenerating}>
                                    {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {isGenerating ? "Generating..." : "Generate"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {generations === undefined ? (
                <div className="text-center py-12 text-gray-400">Loading stories...</div>
            ) : generations.length === 0 ? (
                <div className="rounded-lg border border-dashed p-12 text-center text-gray-400">
                    No stories generated yet. Click &quot;Generate New&quot; to start building.
                </div>
            ) : (
                <div className="space-y-8">
                    {generations.map((gen: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                        <div key={gen._id} className="border rounded-xl bg-white overflow-hidden shadow-sm">
                            <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 bg-white border px-2 py-0.5 rounded mr-3">
                                        {gen.type}
                                    </span>
                                    <span className="font-medium text-gray-700">&quot;{gen.prompt}&quot;</span>
                                </div>
                                <div className="text-xs text-gray-400">
                                    {new Date(gen._creationTime).toLocaleString()}
                                </div>
                            </div>
                            <div className="p-6 grid gap-6">
                                {gen.output_json?.stories?.map((story: any, idx: number) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                    <StoryCard
                                        key={idx}
                                        story={story}
                                        projectId={projectId}
                                        onSave={async (updatedStory) => {
                                            await handleUpdateStory(gen._id, gen.output_json.stories, idx, updatedStory);
                                        }}
                                        users={users}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

