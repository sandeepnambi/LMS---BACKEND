import { Response } from 'express';
import { z } from 'zod';
import contentService from '../services/contentService';
import { AuthRequest } from '../types/express';
import { sendSuccess, sendPaginatedResponse } from '../utils/apiResponse';
import { objectIdSchema } from '../utils/validators';
import { paginationSchema, getPaginationOptions } from '../utils/pagination';
import { ContentType, ContentSource } from '../models/Content';

export class ContentController {
  async getContent(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const content = await contentService.getContentById(id);
    sendSuccess(res, content, 'Content retrieved successfully');
  }

  async searchContent(req: AuthRequest, res: Response): Promise<void> {
    const filters = {
      type: req.query.type as ContentType,
      source: req.query.source as ContentSource,
      category: req.query.category as string,
      tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      search: req.query.search as string,
    };

    const pagination = getPaginationOptions(paginationSchema.parse(req.query));
    const { contents, total } = await contentService.searchContent(filters, pagination);

    sendPaginatedResponse(res, contents, pagination.page, pagination.limit, total);
  }

  async updateContent(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const updates = req.body;
    const content = await contentService.updateContent(id, updates);
    sendSuccess(res, content, 'Content updated successfully');
  }

  async deleteContent(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    await contentService.deleteContent(id);
    sendSuccess(res, null, 'Content deleted successfully');
  }
}

export default new ContentController();
