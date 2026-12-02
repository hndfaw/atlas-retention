import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: unknown[];

  constructor(statusCode: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorBody(error: AppError) {
  return { error: { code: error.code, message: error.message, details: error.details } };
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, _request: FastifyRequest, reply: FastifyReply) => {
    if (error instanceof AppError) {
      void reply.status(error.statusCode).send(errorBody(error));
      return;
    }
    const candidate = error as { validation?: unknown; code?: unknown };
    if (candidate.validation) {
      void reply.status(400).send({
        error: {
          code: "validation_error",
          message: "The request is not valid.",
          details: Array.isArray(candidate.validation) ? candidate.validation : [],
        },
      });
      return;
    }
    if (candidate.code === "SQLITE_CONSTRAINT_UNIQUE") {
      void reply.status(409).send({
        error: { code: "conflict", message: "The request conflicts with existing data.", details: [] },
      });
      return;
    }
    void reply.status(500).send({
      error: { code: "internal_error", message: "An unexpected error occurred.", details: [] },
    });
  });
}
