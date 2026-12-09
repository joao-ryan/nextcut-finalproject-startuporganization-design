import type { NextFunction, Request, Response } from "express";
import { AnyZodObject, ZodSchema } from "zod";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body);
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.query = schema.parse(req.query) as any;
    next();
  };
}

export function validateParams<T extends AnyZodObject>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.params = schema.parse(req.params) as any;
    next();
  };
}
