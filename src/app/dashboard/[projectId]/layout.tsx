"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { use } from "react";

export default function ProjectLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ projectId: string }>;
}) {
    const unwrappedParams = use(params);
    const projectId = unwrappedParams.projectId as Id<"projects">;
    const project = useQuery(api.projects.get, { id: projectId });
    const pathname = usePathname();

    if (project === undefined) {
        return <div className="p-8">Loading project...</div>;
    }

    if (project === null) {
        return <div className="p-8">Project not found.</div>;
    }

    const tabs = [
        { name: "Stories", href: `/dashboard/${projectId}` },
        { name: "Context Library", href: `/dashboard/${projectId}/context` },
        { name: "Settings", href: `/dashboard/${projectId}/settings` },
    ];

    return (
        <div className="flex flex-col h-full">
            <header className="bg-white border-b px-8 py-6">
                <h1 className="text-3xl font-bold text-primary mb-2">{project.name}</h1>
                {project.description && <p className="text-gray-500 mb-6">{project.description}</p>}

                <div className="flex gap-6 border-b border-gray-100 -mb-6">
                    {tabs.map((tab) => {
                        const isActive = pathname === tab.href;
                        return (
                            <Link
                                key={tab.name}
                                href={tab.href}
                                className={cn(
                                    "pb-4 text-sm font-medium transition-colors border-b-2",
                                    isActive
                                        ? "border-primary text-primary"
                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                )}
                            >
                                {tab.name}
                            </Link>
                        );
                    })}
                </div>
            </header>
            <div className="flex-1 p-8">
                {children}
            </div>
        </div>
    );
}
