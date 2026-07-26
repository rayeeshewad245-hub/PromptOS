import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import sharesRouter from "./shares.js";
import sitesRouter from "./sites.js";
import historyRouter from "./history.js";
import projectsRouter from "./projects.js";
import filesRouter from "./files.js";
import gitRouter from "./git.js";
import githubRouter from "./github.js";
import previewRouter from "./preview.js";
import deployRouter from "./deploy.js";
import aiCodeRouter from "./ai-code.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(sharesRouter);
router.use(sitesRouter);
router.use(historyRouter);
router.use(projectsRouter);
router.use(filesRouter);
router.use(gitRouter);
router.use(githubRouter);
router.use(previewRouter);
router.use(deployRouter);
router.use(aiCodeRouter);

export default router;
