package services

import (
	"context"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type GroupEventData struct {
	Id    string `json:"id"`
	Label string `json:"label"`
}

type TaskEventData struct {
	Group GroupEventData `json:"group"`
	Id    string         `json:"id"`
	Label string         `json:"label"`
	Err   string         `json:"err,omitempty"`
}

func RegisterTaskEvents() {
	application.RegisterEvent[GroupEventData]("task:group:create")
	application.RegisterEvent[GroupEventData]("task:group:ended")

	application.RegisterEvent[TaskEventData]("task:queued")
	application.RegisterEvent[TaskEventData]("task:start")
	application.RegisterEvent[TaskEventData]("task:end")
	application.RegisterEvent[TaskEventData]("task:error")
}

type Task struct {
	Id    string
	Label string
	Fn    func() error
}

type TaskStatus struct {
	Id    string
	Label string
	Err   error
}

type TaskGroup struct {
	Id         string
	Label      string
	Concurrent int

	running map[string]*Task
	queued  []*Task

	closed bool

	taskQueued chan struct{}
	taskEnded  chan TaskStatus

	ctx context.Context
	wg  sync.WaitGroup
	mu  sync.Mutex
}

type TaskService struct {
	app *application.App

	tasks map[string]*TaskGroup
	mu    sync.Mutex

	ctx context.Context
}

func NewTaskService(app *application.App, ctx context.Context) *TaskService {
	return &TaskService{
		app:   app,
		tasks: make(map[string]*TaskGroup),
		ctx:   ctx,
	}
}

func (t *TaskService) NewTaskGroup(id, label string, concurrent int) *TaskGroup {
	if concurrent <= 0 {
		concurrent = 1
	}

	group := &TaskGroup{
		Id:         id,
		Label:      label,
		Concurrent: concurrent,

		running: make(map[string]*Task, concurrent),
		queued:  make([]*Task, 0),

		taskQueued: make(chan struct{}, 100),
		taskEnded:  make(chan TaskStatus, concurrent),

		ctx: t.ctx,
	}

	t.mu.Lock()
	t.tasks[group.Id] = group
	t.mu.Unlock()

	t.app.Event.Emit("task:group:create", GroupEventData{
		Id:    group.Id,
		Label: group.Label,
	})

	return group
}

func (t *TaskService) QueueTask(group *TaskGroup, task *Task) {
	group.mu.Lock()
	if group.closed {
		group.mu.Unlock()
		return
	}
	group.queued = append(group.queued, task)
	group.wg.Add(1)
	group.mu.Unlock()

	t.app.Event.Emit("task:queued", TaskEventData{
		Group: GroupEventData{
			Id:    group.Id,
			Label: group.Label,
		},
		Id:    task.Id,
		Label: task.Label,
	})

	group.taskQueued <- struct{}{}
}

func (t *TaskService) Close(group *TaskGroup) {
	group.mu.Lock()
	if group.closed {
		group.mu.Unlock()
		return
	}
	group.closed = true
	group.mu.Unlock()

	select {
	case group.taskQueued <- struct{}{}:
	default:
	}
}

func (t *TaskService) Start(group *TaskGroup) {
	go func() {
		defer t.removeTaskGroup(group)

		for {
			select {
			case endedTask := <-group.taskEnded:
				if endedTask.Err != nil {
					t.app.Event.Emit("task:error", TaskEventData{
						Group: GroupEventData{
							Id:    group.Id,
							Label: group.Label,
						},
						Id:    endedTask.Id,
						Label: endedTask.Label,
						Err:   endedTask.Err.Error(),
					})
				} else {
					t.app.Event.Emit("task:end", TaskEventData{
						Group: GroupEventData{
							Id:    group.Id,
							Label: group.Label,
						},
						Id:    endedTask.Id,
						Label: endedTask.Label,
					})
				}

				group.mu.Lock()
				delete(group.running, endedTask.Id)
				group.mu.Unlock()

			case <-group.taskQueued:

			case <-t.ctx.Done():
				return
			}

			t.NextTask(group)

			if group.closed && len(group.queued) == 0 && len(group.running) == 0 {
				t.app.Event.Emit("task:group:ended", GroupEventData{
					Id:    group.Id,
					Label: group.Label,
				})
				return
			}
		}
	}()
}

func (t *TaskService) NextTask(group *TaskGroup) {
	group.mu.Lock()
	defer group.mu.Unlock()

	if len(group.running) >= group.Concurrent {
		return
	}

	if len(group.queued) == 0 {
		return
	}

	nextTask := group.queued[0]
	group.queued[0] = nil
	group.queued = group.queued[1:]
	if len(group.queued) == 0 {
		group.queued = nil
	}

	group.running[nextTask.Id] = nextTask

	go group.Run(t.ctx, nextTask)
	t.app.Event.Emit("task:start", TaskEventData{
		Group: GroupEventData{Id: group.Id, Label: group.Label},
		Id:    nextTask.Id,
		Label: nextTask.Label,
	})

}

func (t *TaskGroup) isDone() bool {
	t.mu.Lock()
	defer t.mu.Unlock()

	return t.closed && len(t.queued) == 0 && len(t.running) == 0
}

func (t *TaskGroup) Run(ctx context.Context, task *Task) {
	defer t.wg.Done()

	select {
	case <-ctx.Done():
		t.taskEnded <- TaskStatus{
			Id:    task.Id,
			Label: task.Label,
			Err:   ctx.Err(),
		}
	default:
		err := task.Fn()
		t.taskEnded <- TaskStatus{
			Id:    task.Id,
			Label: task.Label,
			Err:   err,
		}
	}
}

func (t *TaskService) getTaskGroup(id string) *TaskGroup {
	t.mu.Lock()
	defer t.mu.Unlock()

	return t.tasks[id]
}

func (t *TaskService) removeTaskGroup(group *TaskGroup) {
	t.mu.Lock()
	defer t.mu.Unlock()

	if t.tasks[group.Id] == group {
		delete(t.tasks, group.Id)
	}
}
