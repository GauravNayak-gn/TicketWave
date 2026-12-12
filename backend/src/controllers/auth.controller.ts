import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export async function register(req: Request, res: Response) {
  const { user, token } = await authService.registerUser(req.body);
  res.status(201).json({ user, token });
}

export async function login(req: Request, res: Response) {
  const { user, token } = await authService.loginUser(req.body);
  res.status(200).json({ user, token });
}

export async function me(req: Request, res: Response) {
  const user = await authService.getCurrentUser(req.user!.id);
  res.status(200).json({ user });
}
