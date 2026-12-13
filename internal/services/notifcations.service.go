package services

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/utils"

	"github.com/gen2brain/beeep"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type NotificationsService struct {
	app *application.App
	db  *generated.Queries

	ctx context.Context
}

func RegisterNotificationsEvents() {
	application.RegisterEvent[application.Void]("notifications:new")
}

func NewNotificationsService(app *application.App, db *generated.Queries, ctx context.Context) *NotificationsService {
	beeep.AppName = app.Config().Name

	return &NotificationsService{
		app,
		db,

		ctx,
	}
}

func (n *NotificationsService) CreateNotification(notifType, title, description string) error {
	err := n.db.CreateNotification(n.ctx, generated.CreateNotificationParams{
		ID:          utils.UuidV7(),
		Type:        notifType,
		Title:       title,
		Description: description,
	})

	beeep.Notify(title, description, n.app.Config().Icon)

	if err != nil {
		return err
	}

	n.app.Event.Emit("notifications:new")
	return nil
}

func (n *NotificationsService) GetNotifications() ([]generated.Notification, error) {
	return n.db.GetNotifications(n.ctx, -1)
}

func (n *NotificationsService) RemoveNotification(id string) error {
	return n.db.RemoveNotificationsById(n.ctx, id)
}

func (n *NotificationsService) RemoveAllNotifications() error {
	return n.db.RemoveAllNotifications(n.ctx)
}

func (n *NotificationsService) ReadNotification(id string) error {
	return n.db.ReadNotification(n.ctx, id)
}

func (n *NotificationsService) ReadAllNotification() error {
	return n.db.ReadAllNotifications(n.ctx)
}
