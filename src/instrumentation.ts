import type { Instrumentation } from "next";
import { isNodeRuntime } from "@/lib/env";

// Logs every uncaught server error. Headers and query strings can hold personal
// data, so only the method, path and route are recorded.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (!isNodeRuntime()) return;
  const { logger } = await import("@/lib/logger");
  const requestId = request.headers["x-vercel-id"];

  logger.error(
    {
      err: error,
      requestId,
      method: request.method,
      path: request.path.split("?")[0],
      route: context.routePath,
      routeType: context.routeType,
    },
    "request failed",
  );
};
