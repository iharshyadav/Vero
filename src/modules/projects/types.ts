import type { inferRouterOutputs } from "@trpc/server";

import type { AppRouter } from "@/trpc/routers/_app";

type Outputs = inferRouterOutputs<AppRouter>;

export type ProjectMessage = Outputs["messages"]["getMany"][number];
export type ProjectFragment = NonNullable<ProjectMessage["fragment"]>;
