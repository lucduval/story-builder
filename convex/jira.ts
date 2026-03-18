"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";


export const pushStory = action({
    args: {
        story: v.object({
            heading: v.string(),
            description: v.string(),
            acceptance_criteria: v.array(v.string()),
            story_format: v.optional(v.string()),
            implementation_details: v.optional(v.string()),
            assigneeId: v.optional(v.string()),
            implementationSubtask: v.optional(v.object({
                assigneeId: v.optional(v.string()),
                estimate: v.optional(v.string()),
            })),
            // standardSubtasks removed as per user request

            // New fields for Idempotency
            jiraKey: v.optional(v.string()),
            jiraId: v.optional(v.string()),
        }),
        jiraDomain: v.string(),
        jiraEmail: v.string(),
        jiraProjectKey: v.string(),
        jiraApiToken: v.string(),
        jiraAcFieldId: v.optional(v.string()),
        jiraSubtaskIssueTypeId: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const { jiraDomain, jiraProjectKey, jiraEmail, jiraApiToken, jiraAcFieldId, jiraSubtaskIssueTypeId } = args;

        const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString('base64');
        const headers = {
            'Authorization': `Basic ${auth}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        // --- Helper: Parse Text for Bold (**) ---
        const parseInline = (text: string) => {
            const parts = text.split(/(\*\*.*?\*\*)/g);
            return parts.map(part => {
                if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                    return {
                        type: "text",
                        text: part.slice(2, -2),
                        marks: [{ type: "strong" }]
                    };
                }
                return { type: "text", text: part };
            }).filter(n => n.text);
        };

        // --- Helper: Convert text block to ADF Nodes ---
        const markdownToADF = (text: string) => {
            if (!text) return [];
            const lines = text.split('\n');
            const nodes: any[] = [];
            let currentListItems: any[] = [];

            const flushList = () => {
                if (currentListItems.length > 0) {
                    nodes.push({ type: "bulletList", content: currentListItems });
                    currentListItems = [];
                }
            };

            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                    const contentStr = trimmed.substring(2);
                    currentListItems.push({
                        type: "listItem",
                        content: [{ type: "paragraph", content: parseInline(contentStr) }]
                    });
                } else {
                    flushList();
                    if (trimmed.length > 0) {
                        nodes.push({ type: "paragraph", content: parseInline(trimmed) });
                    }
                }
            }
            flushList();
            return nodes;
        };

        // --- Step 1: Prepare Parent Fields ---
        const descriptionContent = markdownToADF(args.story.description);

        if (!jiraAcFieldId && args.story.acceptance_criteria.length > 0) {
            descriptionContent.push({
                type: "paragraph",
                content: [{ type: "text", text: "Acceptance Criteria:", marks: [{ type: "strong" }] }]
            });
            descriptionContent.push({
                type: "bulletList",
                content: args.story.acceptance_criteria.map(ac => ({
                    type: "listItem",
                    content: [{ type: "paragraph", content: parseInline(ac) }]
                }))
            });
        }

        const parentFields: any = {
            project: { key: jiraProjectKey },
            summary: args.story.heading,
            issuetype: { name: "Story" },
            description: {
                type: "doc",
                version: 1,
                content: descriptionContent
            }
        };

        // Add Assignee
        if (args.story.assigneeId) {
            parentFields.assignee = { accountId: args.story.assigneeId };
        }

        // Add Acceptance Criteria
        if (jiraAcFieldId && args.story.acceptance_criteria.length > 0) {
            parentFields[jiraAcFieldId] = {
                type: "doc",
                version: 1,
                content: [{
                    type: "bulletList",
                    content: args.story.acceptance_criteria.map(ac => ({
                        type: "listItem",
                        content: [{ type: "paragraph", content: parseInline(ac) }]
                    }))
                }]
            };
        }

        // --- Step 2: Create OR Update Parent ---
        let parentKey = args.story.jiraKey;
        let parentId = args.story.jiraId;
        let parentData;

        if (parentKey) {
            // --- UPDATE EXISTING ---
            console.log(`Updating existing Jira story: ${parentKey}`);

            const updateBody = {
                fields: {
                    summary: parentFields.summary,
                    description: parentFields.description,
                    assignee: parentFields.assignee,
                    [jiraAcFieldId || ""]: parentFields[jiraAcFieldId || ""]
                }
            };
            // Remove undefined keys
            Object.keys(updateBody.fields).forEach(key => updateBody.fields[key] === undefined && delete updateBody.fields[key]);

            const updateRes = await fetch(`https://${jiraDomain}/rest/api/3/issue/${parentKey}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(updateBody)
            });

            if (!updateRes.ok) {
                const txt = await updateRes.text();
                throw new Error(`Failed to update Parent Story ${parentKey}: ${updateRes.status} - ${txt}`);
            }

            parentData = { key: parentKey, id: parentId };
        } else {
            // --- CREATE NEW ---
            // Fallback for AC in description if created new without field ID
            if (!jiraAcFieldId && args.story.acceptance_criteria.length > 0) {
                // Was already handled in description preparation above
            } else if (args.story.acceptance_criteria.length > 0 && !jiraAcFieldId) {
                // Redundant check but keeping logic similar to original flow just in case
            }

            const parentRes = await fetch(`https://${jiraDomain}/rest/api/3/issue`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ fields: parentFields })
            });

            if (!parentRes.ok) {
                const txt = await parentRes.text();
                throw new Error(`Failed to create Parent Story: ${parentRes.status} - ${txt}`);
            }

            const parentDataJson = await parentRes.json();
            parentKey = parentDataJson.key;
            parentId = parentDataJson.id;
            parentData = parentDataJson;
        }

        // --- Step 3: Create Implementation Subtask (only when implementation_details is present) ---
        let createdSubtaskData = null;

        if (args.story.implementation_details) {
            const subtaskSummary = args.story.story_format || "User Story Implementation";
            const subtaskDesc = args.story.implementation_details;

            const subtaskFields: any = {
                project: { key: jiraProjectKey },
                parent: { key: parentKey },
                summary: subtaskSummary.length > 255 ? subtaskSummary.substring(0, 252) + "..." : subtaskSummary,
                issuetype: {
                    id: jiraSubtaskIssueTypeId,
                    name: !jiraSubtaskIssueTypeId ? "Sub-task" : undefined
                },
                description: {
                    type: "doc",
                    version: 1,
                    content: [
                        {
                            type: "paragraph",
                            content: [{ type: "text", text: "Implementation Details:", marks: [{ type: "strong" }] }]
                        },
                        ...markdownToADF(subtaskDesc)
                    ]
                }
            };

            if (args.story.implementationSubtask?.assigneeId) {
                subtaskFields.assignee = { accountId: args.story.implementationSubtask.assigneeId };
            }
            if (args.story.implementationSubtask?.estimate) {
                subtaskFields.timetracking = { originalEstimate: args.story.implementationSubtask.estimate };
            }

            const subtaskRes = await fetch(`https://${jiraDomain}/rest/api/3/issue`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ fields: subtaskFields })
            });

            if (!subtaskRes.ok) {
                const txt = await subtaskRes.text();
                console.error(`Subtask creation failed: ${txt}`);
            }

            if (subtaskRes.ok) createdSubtaskData = await subtaskRes.json();
        }

        return {
            parent: parentData,
            subtask: createdSubtaskData
        };
    }
});

export const getProjectMetadata = action({
    args: {
        jiraDomain: v.string(),
        jiraEmail: v.string(),
        jiraProjectKey: v.string(),
        jiraApiToken: v.string(),
    },
    handler: async (ctx, args) => {
        const { jiraDomain, jiraProjectKey, jiraEmail, jiraApiToken } = args;

        const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString('base64');
        const headers = {
            'Authorization': `Basic ${auth}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        const response = await fetch(`https://${jiraDomain}/rest/api/3/project/${jiraProjectKey}`, {
            method: 'GET',
            headers
        });

        if (!response.ok) {
            const txt = await response.text();
            throw new Error(`Failed to fetch project metadata: ${response.status} - ${txt}`);
        }

        const data = await response.json();
        return {
            issueTypes: data.issueTypes || []
        };
    }
});

export const getFields = action({
    args: {
        jiraDomain: v.string(),
        jiraEmail: v.string(),
        jiraApiToken: v.string(),
    },
    handler: async (ctx, args) => {
        const { jiraDomain, jiraEmail, jiraApiToken } = args;

        const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString('base64');
        const headers = {
            'Authorization': `Basic ${auth}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        const response = await fetch(`https://${jiraDomain}/rest/api/3/field`, {
            method: 'GET',
            headers
        });

        if (!response.ok) {
            const txt = await response.text();
            throw new Error(`Failed to fetch fields: ${response.status} - ${txt}`);
        }

        const data = await response.json();
        return data; // Returns array of field objects
    }
});

export const getUsers = action({
    args: {
        jiraDomain: v.string(),
        jiraEmail: v.string(),
        jiraApiToken: v.string(),
        projectKey: v.string(),
    },
    handler: async (ctx, args) => {
        const { jiraDomain, jiraEmail, jiraApiToken, projectKey } = args;

        const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString('base64');
        const headers = {
            'Authorization': `Basic ${auth}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        };

        const response = await fetch(`https://${jiraDomain}/rest/api/3/user/assignable/search?project=${projectKey}`, {
            method: 'GET',
            headers
        });

        if (!response.ok) {
            const txt = await response.text();
            throw new Error(`Failed to fetch users: ${response.status} - ${txt}`);
        }

        const data = await response.json();
        return data; // Returns array of user objects
    }
});
