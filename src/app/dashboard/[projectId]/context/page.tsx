"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Plus, FileText, Database, Activity, ImageIcon } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { use } from "react";

export default function ContextPage({
    params,
}: {
    params: Promise<{ projectId: Id<"projects"> }>;
}) {
    const unwrappedParams = use(params);
    const projectId = unwrappedParams.projectId;
    const contextItems = useQuery(api.context.list, { projectId });
    const createContext = useMutation(api.context.create);

    const [isOpen, setIsOpen] = useState(false);
    const [name, setName] = useState("");
    const [content, setContent] = useState("");
    const [type, setType] = useState<"text" | "schema_table" | "flow_def">("text");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        await createContext({
            projectId,
            name,
            content,
            type,
        });
        setIsOpen(false);
        setIsSubmitting(false);
        setName("");
        setContent("");
        setType("text");
    };

    const getIcon = (type: string) => {
        switch (type) {
            case "schema_table": return <Database className="h-5 w-5 text-blue-500" />;
            case "flow_def": return <Activity className="h-5 w-5 text-green-500" />;
            case "image": return <ImageIcon className="h-5 w-5 text-purple-500" />;
            default: return <FileText className="h-5 w-5 text-gray-500" />;
        }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-xl font-semibold mb-1">Context Library</h2>
                    <p className="text-sm text-gray-500">Manage schemas, flow definitions, and UI screenshots to guide the AI.</p>
                </div>

                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Context
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Context Item</DialogTitle>
                            <DialogDescription>
                                Paste schema definitions, flow logic JSON, or straight natural language context.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 py-2">
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant={type === "text" ? "default" : "outline"}
                                        onClick={() => setType("text")}
                                        size="sm"
                                    >
                                        General Text
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={type === "schema_table" ? "default" : "outline"}
                                        onClick={() => setType("schema_table")}
                                        size="sm"
                                    >
                                        Schema Table
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={type === "flow_def" ? "default" : "outline"}
                                        onClick={() => setType("flow_def")}
                                        size="sm"
                                    >
                                        Flow Def
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    placeholder="e.g. Case Table Schema"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="content">Content</Label>
                                <Textarea
                                    id="content"
                                    placeholder="Paste JSON schema or text description here..."
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    className="min-h-[200px] font-mono text-xs"
                                    required
                                />
                            </div>
                            <DialogFooter>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? "Saving..." : "Save Context"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {contextItems === undefined ? (
                <div className="text-center py-12 text-gray-400">Loading context...</div>
            ) : contextItems.length === 0 ? (
                <div className="rounded-lg border border-dashed p-12 text-center text-gray-400">
                    No context items yet. Add schemata or screenshots to help the AI understand your system.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {contextItems.map((item) => (
                        <div key={item._id} className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition">
                            <div className="flex items-center gap-2 mb-2">
                                {getIcon(item.type)}
                                <h3 className="font-semibold text-sm truncate" title={item.name}>{item.name}</h3>
                            </div>
                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border capitalize">
                                    {item.type.replace("_", " ")}
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 line-clamp-3 font-mono bg-gray-50 p-2 rounded">
                                {item.content}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
