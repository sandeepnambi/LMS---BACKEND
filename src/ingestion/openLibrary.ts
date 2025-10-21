import axios from 'axios';
import { config } from '../config';
import logger from '../utils/logger';
import { ContentType, ContentSource } from '../models/Content';

interface OpenLibraryBook {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  subject?: string[];
  isbn?: string[];
  cover_i?: number;
}

export class OpenLibraryClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.externalApis.openLibrary.baseUrl;
  }

  async searchBooks(query: string, limit = 10): Promise<any[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/search.json`, {
        params: {
          q: query,
          limit,
        },
      });

      const books = response.data.docs as OpenLibraryBook[];

      return books.map((book) => ({
        title: book.title,
        description: `Book by ${book.author_name?.join(', ') || 'Unknown'}`,
        type: ContentType.BOOK,
        source: ContentSource.OPEN_LIBRARY,
        externalId: book.key,
        url: `${this.baseUrl}${book.key}`,
        metadata: {
          authors: book.author_name || [],
          firstPublishYear: book.first_publish_year,
          subjects: book.subject || [],
          isbn: book.isbn || [],
          coverId: book.cover_i,
        },
        tags: book.subject?.slice(0, 10) || [],
        author: book.author_name?.join(', '),
        publishedDate: book.first_publish_year
          ? new Date(`${book.first_publish_year}-01-01`)
          : undefined,
      }));
    } catch (error) {
      logger.error('Error fetching books from Open Library', { error, query });
      throw error;
    }
  }

  async getBookByISBN(isbn: string): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/isbn/${isbn}.json`);
      const book = response.data;

      return {
        title: book.title,
        description: book.description?.value || book.description || '',
        type: ContentType.BOOK,
        source: ContentSource.OPEN_LIBRARY,
        externalId: book.key,
        url: `${this.baseUrl}${book.key}`,
        metadata: book,
        author: book.authors?.map((a: any) => a.name).join(', '),
      };
    } catch (error) {
      logger.error('Error fetching book by ISBN from Open Library', { error, isbn });
      throw error;
    }
  }
}

export default new OpenLibraryClient();
