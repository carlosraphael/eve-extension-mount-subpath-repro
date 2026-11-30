import { defineAgent } from "eve";
import { mockModel } from "eve/evals";

// No provider calls: call each mounted tool once, then reply with what they returned.
export default defineAgent({
  model: mockModel({
    respond: ({ tools, toolResults }) =>
      toolResults.length === 0
        ? { toolCalls: tools.filter((t) => /^(direct|viasub)__/.test(t.name)).map((t) => ({ name: t.name, input: {} })) }
        : toolResults.map((r) => `${r.name} -> ${JSON.stringify(r.output)}`).join("\n"),
  }),
});
