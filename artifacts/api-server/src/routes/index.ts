import { Router, type IRouter } from "express";
import healthRouter from "./health";
import baseeraRouter from "./baseera";

const router: IRouter = Router();

router.use(healthRouter);
router.use(baseeraRouter);

export default router;
