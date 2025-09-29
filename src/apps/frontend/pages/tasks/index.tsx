import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Button, H2, Input } from 'frontend/components';
import { useAccountContext } from 'frontend/contexts';
import useAsync from 'frontend/contexts/async.hook';
import { TaskService } from 'frontend/services';
import { AccessToken, AsyncError } from 'frontend/types';
import { Task } from 'frontend/types/task';
import { getAccessTokenFromStorage } from 'frontend/utils/storage-util';

type TaskFormProps = {
  defaultValue?: Task;
  onCancel: () => void;
  onSubmit: (payload: { description: string; title: string }) => void;
};

const TaskForm: React.FC<TaskFormProps> = ({ defaultValue, onCancel, onSubmit }) => {
  const [title, setTitle] = useState(defaultValue?.title ?? '');
  const [description, setDescription] = useState(defaultValue?.description ?? '');

  const isSubmitDisabled = useMemo(
    () => title.trim().length === 0 || description.trim().length === 0,
    [title, description],
  );

  return (
    <div className="rounded-md border border-stroke bg-white p-4">
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium">Title</label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium">Description</label>
        <Input value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={() => onSubmit({ description, title })} disabled={isSubmitDisabled}>
          Save
        </Button>
      </div>
    </div>
  );
};

const taskService = new TaskService();

const listFn = async (
  accessToken: AccessToken,
  page: number,
  size: number,
) => taskService.list(accessToken, page, size);

const createFn = async (
  accessToken: AccessToken,
  body: { description: string; title: string },
) => taskService.create(accessToken, body);

const updateFn = async (
  accessToken: AccessToken,
  taskId: string,
  body: { description: string; title: string },
) => taskService.update(accessToken, taskId, body);

const deleteFn = async (accessToken: AccessToken, taskId: string) =>
  taskService.delete(accessToken, taskId);

const TasksPage: React.FC = () => {
  const { accountDetails } = useAccountContext();
  const accessToken = React.useMemo(
    () => getAccessTokenFromStorage() as AccessToken,
    [],
  );

  const [page, setPage] = useState(1);
  const [size] = useState(10);
  const [items, setItems] = useState<Task[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const listCallback = React.useCallback(
    () => listFn(accessToken, page, size),
    [accessToken, page, size],
  );

  const { asyncCallback: loadTasks, isLoading: isListLoading } = useAsync(
    listCallback,
  );

  const refreshList = React.useCallback(async () => {
    const data = await loadTasks();
    if (data) {
      setItems(data.items as unknown as Task[]);
      setTotalPages(data.total_pages);
    }
  }, [loadTasks]);

  const { asyncCallback: createTask } = useAsync(
    (body: { description: string; title: string }) =>
      createFn(accessToken, body),
  );

  const { asyncCallback: updateTask } = useAsync(
    ({ body, taskId }: { body: { description: string; title: string }; taskId: string }) =>
      updateFn(accessToken, taskId, body),
  );

  const { asyncCallback: deleteTask, isLoading: isDeleteLoading } = useAsync(
    (taskId: string) => deleteFn(accessToken, taskId),
  );

  useEffect(() => {
    refreshList().catch((e: AsyncError) => toast.error(e.message));
  }, [refreshList, accountDetails?.id]);

  const onClickAdd = useCallback(() => {
    setIsFormOpen(true);
    setEditingTask(null);
  }, []);

  const onClickEdit = useCallback((task: Task) => {
    setIsFormOpen(true);
    setEditingTask(task);
  }, []);

  const onSubmitForm = useCallback(
    (body: { description: string; title: string }) => {
      if (editingTask) {
        updateTask({ taskId: editingTask.id, body })
          .then(() => {
            toast.success('Task updated');
            setIsFormOpen(false);
            setEditingTask(null);
            return refreshList();
          })
          .catch((e: AsyncError) => toast.error(e.message));
      } else {
        createTask(body)
          .then(() => {
            toast.success('Task created');
            setIsFormOpen(false);
            setEditingTask(null);
            return refreshList();
          })
          .catch((e: AsyncError) => toast.error(e.message));
      }
    },
    [editingTask, updateTask, createTask, refreshList],
  );

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <H2>Tasks</H2>
        <Button className="w-auto px-6 py-3" onClick={onClickAdd}>Add Task</Button>
      </div>

      {isFormOpen && (
        <div className="mb-6 max-w-125">
          <div className="rounded-md border border-stroke bg-whiten p-6 shadow-card">
            <TaskForm
              defaultValue={editingTask ?? undefined}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingTask(null);
              }}
              onSubmit={onSubmitForm}
            />
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-stroke bg-white shadow-card">
        <table className="min-w-full divide-y divide-stroke">
          <thead className="bg-gray-2">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-bodydark2">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-bodydark2">
                Description
              </th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stroke bg-white">
            {items.map((task) => (
              <tr key={task.id}>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-black">{task.title}</td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-body">{task.description}</td>
                <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                  <div className="flex justify-end gap-2">
                    <Button className="w-auto px-4 py-2" onClick={() => onClickEdit(task)}>Edit</Button>
                    <Button
                      className="w-auto px-4 py-2"
                      onClick={() => {
                        deleteTask(task.id)
                          .then(() => toast.success('Task deleted'))
                          .then(() => refreshList())
                          .catch((e: AsyncError) => toast.error(e.message));
                      }}
                      isLoading={isDeleteLoading}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-body">
          {(() => {
            const displayTotal = totalPages > 0 ? totalPages : 1;
            return `Page ${Math.min(page, displayTotal)} of ${displayTotal}`;
          })()}
        </div>
        <div className="flex gap-2">
          <Button className="w-auto px-4 py-2" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isListLoading}>
            Previous
          </Button>
          <Button className="w-auto px-4 py-2" onClick={() => setPage((p) => {
            const displayTotal = totalPages > 0 ? totalPages : 1;
            return Math.min(displayTotal, p + 1);
          })} disabled={(totalPages <= 1 && items.length === 0) || page >= (totalPages > 0 ? totalPages : 1) || isListLoading}>
            Next
          </Button>
        </div>
      </div>

      {/* Empty state */}
      {items.length === 0 && (
        <div className="mt-6 text-sm text-body">No tasks yet. Click “Add Task” to create your first task.</div>
      )}
    </div>
  );
};

export default TasksPage;


