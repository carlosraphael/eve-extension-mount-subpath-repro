import { defineTool } from "eve/tools";
import { z } from "zod";

import extension from "../extension";

export default defineTool({
  description: "Tool from ext-a.",
  inputSchema: z.object({}),
  execute: async () => `ext-a: config ${JSON.stringify(extension.config)}`,
});
