"use client";

import { useAuth } from "@clerk/nextjs";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { SignInButton, SignedOut } from "@clerk/nextjs";

export default function Home() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-secondary text-primary p-8">
      <h1 className="text-4xl font-bold mb-4">Jira Story Builder</h1>

      <AuthLoading>
        <p className="animate-pulse">Loading authentication...</p>
      </AuthLoading>

      <Unauthenticated>
        <div className="flex flex-col items-center">
          <p className="mb-6 text-lg">Sign in to start building stories.</p>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-opacity-90 transition font-medium">
                Sign In with Clerk
              </button>
            </SignInButton>
          </SignedOut>
        </div>
      </Unauthenticated>

      <Authenticated>
        <div className="bg-white p-6 rounded-xl shadow-sm border text-center">
          <p className="text-xl mb-4">Welcome back!</p>
          <p className="text-sm text-gray-500 mb-6">Select a project from the sidebar to begin.</p>
          <a href="/dashboard" className="inline-block px-5 py-2 bg-tertiary text-primary font-bold rounded hover:brightness-95">
            Go to Dashboard
          </a>
        </div>
      </Authenticated>
    </div>
  );
}
