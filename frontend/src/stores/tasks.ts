import { Events } from "@wailsio/runtime";
import { create } from "zustand";
import type {
  GroupEventData,
  TaskEventData,
} from "@services/internal/services/models";

export type TaskGroup = {
  id: string;
  label: string;
  running: Array<TaskEventData>;
  queued: Array<TaskEventData>;
  errored: Array<TaskEventData>;
};

interface TasksState {
  tasks: Partial<Record<string, TaskGroup>>;
  loaded: boolean;
  load: () => () => void;
}

const defaultPool: Omit<TaskGroup, "id" | "label"> = {
  running: [],
  queued: [],
  errored: [],
};

const defaultGroup: TaskGroup = {
  id: "Unknown",
  label: "Unknown",
  ...defaultPool,
};

export const useTasks = create<TasksState>((set) => ({
  tasks: {},
  loaded: false,

  load: () => {
    const handleGroupEnd = ({ data }: { data: GroupEventData }) => {
      set((prev) => {
        const { [data.id]: _, ...updated } = prev.tasks;

        return { tasks: updated };
      });
    };

    const handleGroupCreate = ({ data }: { data: GroupEventData }) => {
      set((prev) => {
        return {
          tasks: {
            ...prev.tasks,
            [data.id]: {
              id: data.id,
              label: data.label,
              ...defaultPool,
            },
          },
        };
      });
    };

    const handleQueued = ({ data }: { data: TaskEventData }) => {
      set((prev) => {
        const groupId = data.group.id;
        const group = prev.tasks[groupId] ?? defaultGroup;

        return {
          tasks: {
            ...prev.tasks,
            [groupId]: {
              ...group,
              queued: [...group.queued, data],
            },
          },
        };
      });
    };

    const handleStart = ({ data }: { data: TaskEventData }) => {
      set((prev) => {
        const groupId = data.group.id;
        const group = prev.tasks[groupId] ?? defaultGroup;

        return {
          tasks: {
            ...prev.tasks,
            [groupId]: {
              ...group,
              queued: group.queued.filter((q) => q.id !== data.id),
              running: [...group.running, data],
            },
          },
        };
      });
    };

    const handleErr = ({ data }: { data: TaskEventData }) => {
      set((prev) => {
        const groupId = data.group.id;
        const group = prev.tasks[groupId] ?? defaultGroup;

        return {
          tasks: {
            ...prev.tasks,
            [groupId]: {
              ...group,
              running: group.running.filter((r) => r.id !== data.id),
              errored: [...group.errored, data].slice(-50),
            },
          },
        };
      });
    };

    const handleEnd = ({ data }: { data: TaskEventData }) => {
      set((prev) => {
        const groupId = data.group.id;
        const group = prev.tasks[groupId] ?? defaultGroup;

        return {
          tasks: {
            ...prev.tasks,
            [groupId]: {
              ...group,
              running: group.running.filter((r) => r.id !== data.id),
            },
          },
        };
      });
    };

    const unsubs = [
      Events.On("task:group:create", handleGroupCreate),
      Events.On("task:group:ended", handleGroupEnd),
      Events.On("task:queued", handleQueued),
      Events.On("task:start", handleStart),
      Events.On("task:error", handleErr),
      Events.On("task:end", handleEnd),
    ];

    set({ loaded: true });

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  },
}));
