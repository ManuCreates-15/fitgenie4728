import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import adminRouter from "./admin";
import workoutRouter from "./workout";
import workoutHistoryRouter from "./workoutHistory";
import prsRouter from "./prs";
import streakRouter from "./streak";
import calculatorRouter from "./calculator";
import progressRouter from "./progress";
import dietRouter from "./diet";
import profileRouter from "./profile";
import plansRouter from "./plans";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminRouter);
router.use(workoutRouter);
router.use(workoutHistoryRouter);
router.use(prsRouter);
router.use(streakRouter);
router.use(calculatorRouter);
router.use(progressRouter);
router.use(dietRouter);
router.use(profileRouter);
router.use(plansRouter);

export default router;
