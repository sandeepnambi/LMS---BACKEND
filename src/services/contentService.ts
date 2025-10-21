import Content, { IContent, ContentType, ContentSource } from '../models/Content';
import { NotFoundError } from '../utils/AppError';
import { PaginationOptions, calculateSkip } from '../utils/pagination';
import logger from '../utils/logger';

export interface CreateContentData {
  title: string;
  description?: string;
  type: ContentType;
  source: ContentSource;
  externalId?: string;
  url?: string;
  metadata?: Record<string, unknown>;
  tags?: string[];
  category?: string;
  difficulty?: string;
  language?: string;
  author?: string;
  publishedDate?: Date;
}

export class ContentService {
  async createContent(data: CreateContentData, userId?: string): Promise<IContent> {
    const content = await Content.create({
      ...data,
      importedBy: userId,
    });

    logger.info('Content created', { contentId: content._id, source: content.source });
    return content;
  }

  async bulkCreateContent(dataArray: CreateContentData[], userId?: string): Promise<IContent[]> {
    const contents = await Content.insertMany(
      dataArray.map((data) => ({
        ...data,
        importedBy: userId,
      }))
    );

    logger.info('Bulk content created', { count: contents.length });
    return contents.map(content => ({
      ...content.toObject(),
      metadata: content.metadata || {}
    })) as unknown as IContent[];
  }

  async getContentById(contentId: string): Promise<IContent> {
    const content = await Content.findById(contentId);
    if (!content) {
      throw new NotFoundError('Content');
    }
    return content;
  }

  async searchContent(
    filters: {
      type?: ContentType;
      source?: ContentSource;
      category?: string;
      tags?: string[];
      search?: string;
    },
    pagination: PaginationOptions
  ): Promise<{ contents: IContent[]; total: number }> {
    const query: Record<string, unknown> = { isActive: true };

    if (filters.type) query.type = filters.type;
    if (filters.source) query.source = filters.source;
    if (filters.category) query.category = filters.category;
    if (filters.tags && filters.tags.length > 0) query.tags = { $in: filters.tags };
    if (filters.search) query.$text = { $search: filters.search };

    const [contents, total] = await Promise.all([
      Content.find(query)
        .sort({ importedAt: -1 })
        .skip(calculateSkip(pagination.page, pagination.limit))
        .limit(pagination.limit),
      Content.countDocuments(query),
    ]);

    return { contents, total };
  }

  async updateContent(contentId: string, updates: Partial<CreateContentData>): Promise<IContent> {
    const content = await Content.findByIdAndUpdate(contentId, updates, {
      new: true,
      runValidators: true,
    });

    if (!content) {
      throw new NotFoundError('Content');
    }

    logger.info('Content updated', { contentId });
    return content;
  }

  async deleteContent(contentId: string): Promise<void> {
    await Content.findByIdAndDelete(contentId);
    logger.info('Content deleted', { contentId });
  }
}

export default new ContentService();
