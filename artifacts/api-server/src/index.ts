import app from "./app";
import { logger } from "./lib/logger";

// Vercel runs the exported Express app as a serverless function and manages
// the request lifecycle. Only start a listener when running outside Vercel.
export default app;

if (!process.env.VERCEL) {
  const rawPort = process.env.PORT ?? "3000";
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
}
