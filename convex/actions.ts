"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const generateStories = action({
    args: {
        projectId: v.id("projects"),
        type: v.union(v.literal("story"), v.literal("feature")),
        prompt: v.string(),
        specificContext: v.optional(v.string()),
        model: v.optional(v.string()),
        includeImplementation: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        // 1. Fetch Context Items
        // In a real app, we would use vector search here if there are many items.
        // For now, we fetch all items for the project.
        const contextItems = await ctx.runQuery(api.context.list, { projectId: args.projectId });

        let contextString = "";
        if (contextItems.length > 0) {
            contextString = "Here is the relevant technical context/schema/flows:\n";
            contextItems.forEach((item: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                contextString += `--- ${item.name} (${item.type}) ---\n${item.content}\n\n`;
            });
        }

        if (args.specificContext) {
            contextString += `\n\n--- Specific Context for this Story ---\n${args.specificContext}\n\n`;
        }

        // 2. Construct System Prompt
        const includeImpl = args.includeImplementation !== false; // default true
        const implSchemaLine = includeImpl
            ? `\n          "implementation_details": "String - Detailed technical implementation. If it involves a Power Automate Flow, strictly follow this format: '**Flow Name:** [Name]\\n**Trigger:** [Trigger]\\n**Steps:**\\n- [Step 1]\\n- [Step 2]'. If it involves tables, list the exact column names."`
            : `\n          "implementation_details": null`;
        const implStyleLine = includeImpl
            ? `\n    - Implementation: VERY DETAILED. Use markdown for the implementation details field (bolding, lists).`
            : `\n    - Implementation: Do NOT include any implementation details. Set implementation_details to null.`;

        const systemPrompt = `You are an expert PO and Solutions Architect.
    You create Jira stories based on natural language requirements.
    
    Structure your response purely as a JSON object with this shape:
    {
      "stories": [
        {
          "heading": "String - Short title",
          "description": "String - High level description telling the dev WHY we are doing this.",
          "acceptance_criteria": ["String - Detailed step-by-step criterion", "String"],
          "story_format": "As a [role], I want [feature] so that [benefit]",${implSchemaLine}
        }
      ]
    }

    If the user asks for a FEATURE, break it down into multiple logical stories.
    If the user asks for a STORY, return a single story.
    
    Style Guide:
    - Main heading: "Build a new table..." or "Update flow..."
    - Description: Contextual and motivational.
    - Acceptance Criteria: Written from the perspective of someone testing the system — clear, non-technical and easy to follow. ALWAYS lead with the front-end steps first (what the user sees and does in the UI), before any back-end or system behaviour. This way a tester can follow the steps from the top without needing technical knowledge. Each criterion MUST be a single complete, self-contained statement that describes a full behaviour or outcome on its own — never split a scenario across multiple bullet points using Given/When/Then fragments. Bad example (do NOT do this): "Given an email is sent from an internal address" / "When the system processes it" / "Then it should be ignored" — these three lines are one scenario and must be combined. Good example: "When an email is received from an internal employee (contains 'ttt'), any attachments must be ignored and no files are created." Aim for concise, complete sentences.
    - Field Names: ALWAYS use the display name of a field or table, never the logical/technical name. For example, write "Invoice ID" not "new_invoicesid", write "Customer" not "_ttt_customer_value", write "Status" not "statecode". This applies to every section: acceptance criteria, description, and implementation details.${implStyleLine}
    `;

        // 3. Call Google Gemini
        const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
        const model = genAI.getGenerativeModel({
            model: args.model || "gemini-2.0-flash",
            systemInstruction: systemPrompt,
        });

        const result = await model.generateContent({
            contents: [
                { role: "user", parts: [{ text: `${contextString}\n\nUser Request (${args.type}): ${args.prompt}` }] }
            ],
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const responseContent = result.response.text();
        if (!responseContent) throw new Error("No response from AI");

        const parsed = JSON.parse(responseContent);

        // 4. Save the generation (Mutation) 
        // We need a mutation to save this. 
        // Actually, usually we return the data to the client or save it. 
        // Let's safe it to the 'generations' table via a mutation.

        await ctx.runMutation(api.generations.save, {
            projectId: args.projectId,
            type: args.type,
            prompt: args.prompt,
            specificContext: args.specificContext,
            output_json: parsed,
            status: "completed"
        });

        return parsed;
    },
});
