declare global {
  namespace Express {
    interface Request {
      /** Populated by requireAuth after verifying the JWT. */
      user?: {
        id: string;
        role: 'USER' | 'ADMIN';
      };
    }
  }
}

export {};
