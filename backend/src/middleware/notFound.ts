import { Request, Response, NextFunction } from "express";
import { AppError } from "./errorHandler";

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  // Ignore webpack hot-update requests (development only)
  if (req.originalUrl.includes(".hot-update.")) {
    res.status(404).end();
    return;
  }

  const error = new Error(`Not Found - ${req.originalUrl}`) as AppError;
  error.statusCode = 404;
  next(error);
};
