// Errors that services throw to describe why a request cannot be completed.
// Routes translate them into HTTP responses with toErrorResponse (lib/http.ts).

export class ServiceError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

// 400: the input breaks a rule (missing name, bad id, ...)
export class ValidationError extends ServiceError {
  constructor(message: string) {
    super(message, 400);
  }
}

// 401: the request needs a signed-in user
export class UnauthorizedError extends ServiceError {
  constructor(message = "Sign in required") {
    super(message, 401);
  }
}

// 403: signed in, but the role does not allow this action
export class ForbiddenError extends ServiceError {
  constructor(message = "You do not have permission to do this") {
    super(message, 403);
  }
}

// 404: the record does not exist, or the caller may not know it exists
export class NotFoundError extends ServiceError {
  constructor(message = "Not found") {
    super(message, 404);
  }
}

// 409: the request conflicts with existing data (duplicate entry, ...)
export class ConflictError extends ServiceError {
  constructor(message: string) {
    super(message, 409);
  }
}
