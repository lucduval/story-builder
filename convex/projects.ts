import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const create = mutation({
    args: {
        name: v.string(),
        description: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new Error("Unauthenticated call to mutation");
        }
        const user = identity.subject;

        const projectId = await ctx.db.insert("projects", {
            name: args.name,
            description: args.description,
            userId: user,
        });

        return projectId;
    },
});

export const update = mutation({
    args: {
        id: v.id("projects"),
        name: v.optional(v.string()),
        description: v.optional(v.string()),
        jiraConfig: v.optional(v.object({
            domain: v.string(),
            projectKey: v.string(),
            email: v.string(),
            apiToken: v.string(),
            acceptanceCriteriaFieldId: v.optional(v.string()),
            subtaskIssueTypeId: v.optional(v.string()),
        })),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthenticated");

        const { id, ...fields } = args;
        // In real app check ownership

        await ctx.db.patch(id, fields);
    }
})

export const list = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            return [];
        }
        const user = identity.subject;

        const projects = await ctx.db
            .query("projects")
            .withIndex("by_user", (q) => q.eq("userId", user))
            .collect();

        return projects;
    },
});

export const get = query({
    args: { id: v.id("projects") },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            return null;
        }
        // In a real app check ownership here

        return await ctx.db.get(args.id);
    },
});
