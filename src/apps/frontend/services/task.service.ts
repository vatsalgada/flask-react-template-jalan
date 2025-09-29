import APIService from 'frontend/services/api.service';
import { AccessToken, ApiResponse } from 'frontend/types';
import { JsonObject } from 'frontend/types/common-types';
import { CreateTaskRequest, PaginationResultJSON, Task, UpdateTaskRequest } from 'frontend/types/task';

export default class TaskService extends APIService {
  list = async (
    accessToken: AccessToken,
    page = 1,
    size = 10,
  ): Promise<ApiResponse<PaginationResultJSON<Task>>> => {
    const response = await this.apiClient.get<PaginationResultJSON<JsonObject>>( 
      `/accounts/${accessToken.accountId}/tasks`,
      {
        headers: { Authorization: `Bearer ${accessToken.token}` },
        params: { page, size },
      },
    );

    const json = response.data;
    const tasks = (json.items ?? []).map((t) => new Task(t));
    return new ApiResponse<PaginationResultJSON<Task>>({
      items: tasks,
      pagination_params: json.pagination_params,
      total_count: json.total_count,
      total_pages: json.total_pages,
    });
  };

  get = async (
    accessToken: AccessToken,
    taskId: string,
  ): Promise<ApiResponse<Task>> => {
    const response = await this.apiClient.get<JsonObject>(
      `/accounts/${accessToken.accountId}/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${accessToken.token}` } },
    );
    return new ApiResponse(new Task(response.data));
  };

  create = async (
    accessToken: AccessToken,
    body: CreateTaskRequest,
  ): Promise<ApiResponse<Task>> => {
    const response = await this.apiClient.post<JsonObject>(
      `/accounts/${accessToken.accountId}/tasks`,
      body,
      { headers: { Authorization: `Bearer ${accessToken.token}` } },
    );
    return new ApiResponse(new Task(response.data));
  };

  update = async (
    accessToken: AccessToken,
    taskId: string,
    body: UpdateTaskRequest,
  ): Promise<ApiResponse<Task>> => {
    const response = await this.apiClient.patch<JsonObject>(
      `/accounts/${accessToken.accountId}/tasks/${taskId}`,
      body,
      { headers: { Authorization: `Bearer ${accessToken.token}` } },
    );
    return new ApiResponse(new Task(response.data));
  };

  delete = async (
    accessToken: AccessToken,
    taskId: string,
  ): Promise<ApiResponse<void>> =>
    this.apiClient.delete(
      `/accounts/${accessToken.accountId}/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${accessToken.token}` } },
    );
}


