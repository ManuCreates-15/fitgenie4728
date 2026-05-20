import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workoutRouter from "./workout";
import calculatorRouter from "./calculator";
import progressRouter from "./progress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workoutRouter);
router.use(calculatorRouter);
router.use(progressRouter);

export default router;
