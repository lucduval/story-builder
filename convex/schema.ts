import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    // Projects: Top level container
    projects: defineTable({
        name: v.string(),
        description: v.optional(v.string()),
        userId: v.string(), // Clerk Subject ID
        jiraConfig: v.optional(v.object({
            domain: v.string(), // e.g., "your-domain.atlassian.net"
            projectKey: v.string(),
            email: v.string(),
            apiToken: v.string(),
            acceptanceCriteriaFieldId: v.optional(v.string()),
            subtaskIssueTypeId: v.optional(v.string()), // ID of the Sub-task Link type
        })),
    }).index("by_user", ["userId"]),

    // Context Items: Uploaded schemas, flows, screenshots
    context_items: defineTable({
        projectId: v.id("projects"),
        type: v.union(
            v.literal("text"),
            v.literal("image"),
            v.literal("schema_table"),
            v.literal("flow_def")
        ),
        name: v.string(), // e.g., "Case Table Schema"
        content: v.string(), // The raw text or summary to feed to AI
        embedding: v.optional(v.array(v.float64())), // For vector search later
        metadata: v.optional(v.any()), // Original file ID or external ID
    })
        .index("by_project", ["projectId"])
        .vectorIndex("by_embedding", {
            vectorField: "embedding",
            dimensions: 1536, // Standard OpenAI dimensions
            filterFields: ["projectId"],
        }),

    // Generations: The stories created
    generations: defineTable({
        projectId: v.id("projects"),
        type: v.union(v.literal("story"), v.literal("feature")),
        prompt: v.string(),
        specificContext: v.optional(v.string()),
        output_json: v.optional(v.any()), // Storing the structured response
        status: v.union(
            v.literal("pending"),
            v.literal("completed"),
            v.literal("failed")
        ),
    }).index("by_project", ["projectId"]),
});
