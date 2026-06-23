import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import sharesRouter from "./shares";
import sitesRouter from "./sites";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(sharesRouter);
router.use(sitesRouter);

export default router;
