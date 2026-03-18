"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Plus, Layout, FolderKanban, LogOut } from "lucide-react";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function AppSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const projects = useQuery(api.projects.list);
    const createProject = useMutation(api.projects.create);
    const { user } = useUser();

    const [isCreating, setIsCreating] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const projectId = await createProject({ name, description });
            setIsCreating(false);
            setName("");
            setDescription("");
            router.push(`/dashboard/${projectId}`);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex h-screen w-64 flex-col border-r bg-secondary text-primary">
            <div className="flex h-14 items-center border-b px-4">
                <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                    <img src="/logo.png" alt="Logo" className="h-8 w-8 object-contain" />
                    <span>Story Builder</span>
                </Link>
            </div>

            <div className="flex-1 overflow-auto py-4">
                <div className="px-4 mb-4">
                    <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Projects
                    </h2>
                    <nav className="grid gap-1">
                        {projects === undefined ? (
                            <div className="px-2 text-sm text-gray-400">Loading...</div>
                        ) : projects.length === 0 ? (
                            <div className="px-2 text-sm text-gray-400">No projects yet.</div>
                        ) : (
                            projects.map((project) => (
                                <Link
                                    key={project._id}
                                    href={`/dashboard/${project._id}`}
                                    className={cn(
                                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-gray-100 transition-colors",
                                        pathname.includes(project._id) ? "bg-gray-100 text-primary" : "text-gray-600"
                                    )}
                                >
                                    <FolderKanban className="h-4 w-4" />
                                    {project.name}
                                </Link>
                            ))
                        )}
                    </nav>
                </div>

                <div className="px-4">
                    <Dialog open={isCreating} onOpenChange={setIsCreating}>
                        <DialogTrigger asChild>
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full justify-start gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                New Project
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Project</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleCreateProject} className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Project Name</Label>
                                    <Input
                                        id="name"
                                        placeholder="e.g. Website Re-design"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="description">Description (Optional)</Label>
                                    <Textarea
                                        id="description"
                                        placeholder="Brief goal of the project..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    />
                                </div>
                                <DialogFooter>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Creating..." : "Create Project"}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="border-t p-4">
                <div className="flex items-center gap-3 mb-4">
                    {user?.imageUrl && (
                        <img src={user.imageUrl} alt="User" className="h-8 w-8 rounded-full" />
                    )}
                    <div className="text-sm font-medium truncate">
                        {user?.fullName || user?.firstName || "User"}
                    </div>
                </div>
                <SignOutButton>
                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50">
                        <LogOut className="h-4 w-4" />
                        Sign Out
                    </Button>
                </SignOutButton>
            </div>
        </div>
    );
}
