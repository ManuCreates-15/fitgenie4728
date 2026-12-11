import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
const configuredOrigins = new Set(
  (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const allowedOrigins = new Set([
  "https://fitgenie4728.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  ...configuredOrigins,
]);
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const isFitGeniePreview = /^https:\/\/fitgenie4728-[a-z0-9-]+-manuuu\.vercel\.app$/.test(origin);
    if (allowedOrigins.has(origin) || isFitGeniePreview) return callback(null, true);
    return callback(new Error("Origin is not allowed by FitGenie CORS policy"));
  },
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware);

app.use("/api", router);

export default app;
