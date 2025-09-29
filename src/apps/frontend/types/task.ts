import { JsonObject } from 'frontend/types/common-types';

export class Task {
  id: string;
  accountId: string;
  description: string;
  title: string;

  constructor(json: JsonObject) {
    this.id = (json.id as string) ?? '';
    this.accountId = (json.account_id as string) ?? '';
    this.description = (json.description as string) ?? '';
    this.title = (json.title as string) ?? '';
  }
}

export type CreateTaskRequest = {
  description: string;
  title: string;
};

export type UpdateTaskRequest = CreateTaskRequest;

export type PaginationParamsJSON = {
  offset: number;
  page: number;
  size: number;
};

export type PaginationResultJSON<T> = {
  items: T[];
  pagination_params: PaginationParamsJSON;
  total_count: number;
  total_pages: number;
};


