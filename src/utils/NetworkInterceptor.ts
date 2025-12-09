import { Page, Route } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface InterceptRule {
  urlPattern: string | RegExp;
  method?: string;
  mockResponse?: any;
  modifyRequest?: (route: Route) => void;
  modifyResponse?: (response: any) => any;
}

export class NetworkInterceptor {
  private logger = Logger.getInstance();
  private rules: InterceptRule[] = [];

  constructor(private page: Page) {}

  addRule(rule: InterceptRule) {
    this.rules.push(rule);
  }

  async startIntercepting() {
    await this.page.route('**/*', async (route) => {
      const request = route.request();
      const url = request.url();
      const method = request.method();

      const matchedRule = this.rules.find(rule => {
        const urlMatch = typeof rule.urlPattern === 'string' 
          ? url.includes(rule.urlPattern)
          : rule.urlPattern.test(url);
        const methodMatch = !rule.method || rule.method === method;
        return urlMatch && methodMatch;
      });

      if (matchedRule) {
        this.logger.info(`Intercepted: ${method} ${url}`);

        if (matchedRule.mockResponse) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(matchedRule.mockResponse)
          });
          return;
        }

        if (matchedRule.modifyRequest) {
          matchedRule.modifyRequest(route);
          return;
        }
      }

      await route.continue();
    });
  }

  async blockResources(types: string[]) {
    await this.page.route('**/*', (route) => {
      if (types.includes(route.request().resourceType())) {
        route.abort();
      } else {
        route.continue();
      }
    });
  }

  async mockAPI(urlPattern: string, response: any) {
    this.addRule({
      urlPattern,
      mockResponse: response
    });
  }

  clear() {
    this.rules = [];
  }
}
