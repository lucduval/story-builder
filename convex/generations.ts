import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const save = mutation({
    args: {
        projectId: v.id("projects"),
        type: v.union(v.literal("story"), v.literal("feature")),
        prompt: v.string(),
        specificContext: v.optional(v.string()),
        output_json: v.any(),
        status: v.string(),
    },
    handler: async (ctx, args) => {
        // Check auth
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthenticated");

        const id = await ctx.db.insert("generations", {
            projectId: args.projectId,
            type: args.type as "story" | "feature",
            prompt: args.prompt,
            specificContext: args.specificContext,
            output_json: args.output_json,
            status: args.status as "pending" | "completed" | "failed",
        });
        return id;
    },
});

export const list = query({
    args: { projectId: v.id("projects") },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("generations")
            .withIndex("by_project", q => q.eq("projectId", args.projectId))
            .order("desc") // Newest first
            .collect();
    }
});

export const update = mutation({
    args: {
        id: v.id("generations"),
        output_json: v.any(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthenticated");

        await ctx.db.patch(args.id, {
            output_json: args.output_json
        });
    }
});
