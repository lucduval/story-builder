import { Layout } from "lucide-react";

export default function DashboardPage() {
    return (
        <div className="flex h-full flex-col items-center justify-center p-8 text-center text-gray-500">
            <div className="mb-4 rounded-full bg-gray-100 p-4">
                <Layout className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Story Builder</h2>
            <p className="max-w-md">Select a project from the sidebar or create a new one to start writing Jira stories.</p>
        </div>
    );
}
