import axios from 'axios';
import { config } from '../config';
import logger from '../utils/logger';
import { ContentType, ContentSource } from '../models/Content';

interface OpenAlexWork {
  id: string;
  title: string;
  abstract?: string;
  publication_date?: string;
  type: string;
  authorships?: Array<{ author: { display_name: string } }>;
  primary_topic?: { display_name: string };
  keywords?: Array<{ display_name: string }>;
  doi?: string;
}

export class OpenAlexClient {
  private baseUrl: string;
  private email?: string;

  constructor() {
    this.baseUrl = config.externalApis.openAlex.baseUrl;
    this.email = config.externalApis.openAlex.email;
  }

  async searchArticles(query: string, limit = 10): Promise<any[]> {
    try {
      const params: Record<string, any> = {
        search: query,
        per_page: limit,
      };

      if (this.email) {
        params.mailto = this.email;
      }

      const response = await axios.get(`${this.baseUrl}/works`, { params });

      const works = response.data.results as OpenAlexWork[];

      return works.map((work) => ({
        title: work.title,
        description: work.abstract || '',
        type: ContentType.ARTICLE,
        source: ContentSource.OPENALEX,
        externalId: work.id,
        url: work.doi ? `https://doi.org/${work.doi}` : work.id,
        metadata: {
          type: work.type,
          doi: work.doi,
          authorships: work.authorships,
          topic: work.primary_topic,
          keywords: work.keywords,
        },
        tags: work.keywords?.map((k) => k.display_name).slice(0, 10) || [],
        category: work.primary_topic?.display_name,
        author: work.authorships?.map((a) => a.author.display_name).join(', '),
        publishedDate: work.publication_date ? new Date(work.publication_date) : undefined,
      }));
    } catch (error) {
      logger.error('Error fetching articles from OpenAlex', { error, query });
      throw error;
    }
  }

  async getWorkById(id: string): Promise<any> {
    try {
      const params: Record<string, any> = {};
      if (this.email) {
        params.mailto = this.email;
      }

      const response = await axios.get(`${this.baseUrl}/works/${id}`, { params });
      const work = response.data;

      return {
        title: work.title,
        description: work.abstract || '',
        type: ContentType.ARTICLE,
        source: ContentSource.OPENALEX,
        externalId: work.id,
        url: work.doi ? `https://doi.org/${work.doi}` : work.id,
        metadata: work,
        author: work.authorships?.map((a: any) => a.author.display_name).join(', '),
        publishedDate: work.publication_date ? new Date(work.publication_date) : undefined,
      };
    } catch (error) {
      logger.error('Error fetching work from OpenAlex', { error, id });
      throw error;
    }
  }
}

export default new OpenAlexClient();
