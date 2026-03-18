"use client";

import { AppSidebar } from "@/components/AppSidebar";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { RedirectToSignIn } from "@clerk/nextjs";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <AuthLoading>
                <div className="flex h-screen items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </AuthLoading>
            <Unauthenticated>
                <RedirectToSignIn />
            </Unauthenticated>
            <Authenticated>
                <div className="flex h-screen w-full bg-white">
                    <AppSidebar />
                    <main className="flex-1 overflow-auto bg-gray-50">
                        {children}
                    </main>
                </div>
            </Authenticated>
        </>
    );
}
