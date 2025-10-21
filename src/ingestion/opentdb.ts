import axios from 'axios';
import { config } from '../config';
import logger from '../utils/logger';
import { ContentType, ContentSource } from '../models/Content';

interface OpenTDBQuestion {
  category: string;
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

export class OpenTDBClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.externalApis.openTdb.baseUrl;
  }

  async getQuestions(amount = 10, category?: number, difficulty?: string): Promise<any[]> {
    try {
      const params: Record<string, any> = {
        amount,
      };

      if (category) {
        params.category = category;
      }

      if (difficulty) {
        params.difficulty = difficulty;
      }

      const response = await axios.get(this.baseUrl, { params });

      if (response.data.response_code !== 0) {
        throw new Error('Failed to fetch questions from OpenTDB');
      }

      const questions = response.data.results as OpenTDBQuestion[];

      return questions.map((q, index) => ({
        title: this.decodeHtml(q.question),
        description: `${q.type} question from ${q.category}`,
        type: ContentType.QUIZ_QUESTION,
        source: ContentSource.OPENTDB,
        externalId: `${q.category}-${index}`,
        metadata: {
          type: q.type,
          correctAnswer: this.decodeHtml(q.correct_answer),
          incorrectAnswers: q.incorrect_answers.map((a) => this.decodeHtml(a)),
          allAnswers: this.shuffleArray([
            this.decodeHtml(q.correct_answer),
            ...q.incorrect_answers.map((a) => this.decodeHtml(a)),
          ]),
        },
        category: q.category,
        difficulty: q.difficulty,
        tags: [q.category, q.difficulty, q.type],
      }));
    } catch (error) {
      logger.error('Error fetching questions from OpenTDB', { error });
      throw error;
    }
  }

  async getCategories(): Promise<any[]> {
    try {
      const response = await axios.get('https://opentdb.com/api_category.php');
      return response.data.trivia_categories;
    } catch (error) {
      logger.error('Error fetching categories from OpenTDB', { error });
      throw error;
    }
  }

  private decodeHtml(html: string): string {
    const entities: Record<string, string> = {
      '&quot;': '"',
      '&#039;': "'",
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
    };

    return html.replace(/&[^;]+;/g, (match) => entities[match] || match);
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    return shuffled;
  }
}

export default new OpenTDBClient();
