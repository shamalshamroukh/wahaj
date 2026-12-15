import { Router, type IRouter } from "express";
import { handleBaseeraReport } from "@workspace/baseera/server";

const router: IRouter = Router();

router.post("/baseera", async (req, res): Promise<void> => {
  const result = await handleBaseeraReport({
    body: req.body,
    authorization: req.header("authorization"),
    env: process.env,
  });

  for (const [name, value] of Object.entries(result.headers ?? {})) {
    res.setHeader(name, value);
  }

  if (result.status >= 500) {
    req.log.warn(
      { status: result.status, diagnostic: result.diagnostic },
      "BASEERA report request failed",
    );
  }
  res.status(result.status).json(result.body);
});

export default router;
