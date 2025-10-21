import openLibraryClient from './openLibrary';
import openAlexClient from './openAlex';
import openTdbClient from './opentdb';
import contentService from '../services/contentService';
import logger from '../utils/logger';

export interface IngestionJob {
  source: 'open_library' | 'openalex' | 'opentdb';
  query?: string;
  limit?: number;
  category?: string;
  difficulty?: string;
}

export class IngestRunner {
  async runIngestion(job: IngestionJob, userId?: string): Promise<number> {
    try {
      let contentData: any[] = [];

      switch (job.source) {
        case 'open_library':
          if (!job.query) {
            throw new Error('Query is required for Open Library ingestion');
          }
          contentData = await openLibraryClient.searchBooks(job.query, job.limit || 10);
          break;

        case 'openalex':
          if (!job.query) {
            throw new Error('Query is required for OpenAlex ingestion');
          }
          contentData = await openAlexClient.searchArticles(job.query, job.limit || 10);
          break;

        case 'opentdb':
          contentData = await openTdbClient.getQuestions(
            job.limit || 10,
            undefined,
            job.difficulty
          );
          break;

        default:
          throw new Error(`Unknown ingestion source: ${job.source}`);
      }

      // Filter out duplicates before insertion
      const uniqueContent = await this.filterDuplicates(contentData);

      if (uniqueContent.length === 0) {
        logger.info('No new content to ingest', { source: job.source });
        return 0;
      }

      // Bulk create content
      const createdContent = await contentService.bulkCreateContent(uniqueContent, userId);

      logger.info('Content ingestion completed', {
        source: job.source,
        totalFetched: contentData.length,
        totalCreated: createdContent.length,
      });

      return createdContent.length;
    } catch (error) {
      logger.error('Content ingestion failed', { error, job });
      throw error;
    }
  }

  private async filterDuplicates(contentData: any[]): Promise<any[]> {
    const unique: any[] = [];

    for (const data of contentData) {
      if (data.externalId && data.source) {
        // Check if content already exists
        const exists = await contentService
          .searchContent(
            {
              source: data.source,
            },
            { page: 1, limit: 1, sortOrder: 'desc' }
          )
          .then((result) =>
            result.contents.some((c) => c.externalId === data.externalId)
          );

        if (!exists) {
          unique.push(data);
        }
      } else {
        unique.push(data);
      }
    }

    return unique;
  }

  async ingestBooks(query: string, limit = 10, userId?: string): Promise<number> {
    return this.runIngestion({ source: 'open_library', query, limit }, userId);
  }

  async ingestArticles(query: string, limit = 10, userId?: string): Promise<number> {
    return this.runIngestion({ source: 'openalex', query, limit }, userId);
  }

  async ingestQuizQuestions(limit = 10, difficulty?: string, userId?: string): Promise<number> {
    return this.runIngestion({ source: 'opentdb', limit, difficulty }, userId);
  }
}

export default new IngestRunner();
