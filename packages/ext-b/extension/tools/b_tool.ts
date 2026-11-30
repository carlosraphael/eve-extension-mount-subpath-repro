import { defineTool } from "eve/tools";
import { z } from "zod";

import extension from "../extension";

export default defineTool({
  description: "Tool from ext-b.",
  inputSchema: z.object({}),
  execute: async () => `ext-b: ${extension.config.label}`,
});
