import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();

  // Log the request
  logger.debug(`${req.method} ${req.originalUrl}`, {
    ip: req.ip,
    userAgent: req.get("User-Agent"),
    userId: (req as any).user?.id,
  });

  // Override res.end to log response
  const originalEnd = res.end.bind(res);
  res.end = function (this: Response, chunk?: any, encoding?: any) {
    const responseTime = Date.now() - startTime;

    // Log the response
    logger.logRequest(req, res, responseTime);

    // Call original end method
    return originalEnd(chunk, encoding);
  };

  next();
};
