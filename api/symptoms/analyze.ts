import type { Request, Response } from 'express';
import { handleSymptomsAnalyze, runVercelHandler } from '../_handlers';

export default async function handler(req: Request, res: Response): Promise<void> {
  await runVercelHandler(req, res, 'POST', handleSymptomsAnalyze);
}
