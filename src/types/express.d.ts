declare namespace Express {
  interface Request {
    user?: {
      userId: string;
      phone: string;
    };
  }
}
