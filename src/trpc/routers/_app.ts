import { billingRouter } from "@/modules/billing/server/procedures";
import { fragmentRouter } from "@/modules/fragments/server/procedures";
import { messageRouter } from "@/modules/messages/server/procedures";
import { projectRouter } from "@/modules/projects/server/procedures";
import { usageRouter } from "@/modules/usage/server/procedures";

import { createTRPCRouter } from "../init";

export const appRouter = createTRPCRouter({
  messages: messageRouter,
  projects: projectRouter,
  usage: usageRouter,
  fragments: fragmentRouter,
  billing: billingRouter,
});

export type AppRouter = typeof appRouter;
