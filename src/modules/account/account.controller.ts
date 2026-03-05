import { Request, Response, NextFunction } from 'express';
import * as accountService from './account.service';

export async function exportData(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await accountService.exportUserData(userId);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const confirmation = (req.body as { confirmation?: string })?.confirmation;
    if (typeof confirmation !== 'string') {
      res.status(400).json({ error: 'Bad Request', message: 'confirmation is required' });
      return;
    }
    await accountService.deleteAccount(userId, confirmation);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
