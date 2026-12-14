package services

import (
	"trackfm/db/generated"
	"trackfm/internal/utils"

	"github.com/gen2brain/beeep"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type NotificationsService struct {
	app *App
}

func RegisterNotificationsEvents() {
	application.RegisterEvent[application.Void]("notifications:new")
}

func NewNotificationsService(app *App) *NotificationsService {
	beeep.AppName = app.Core.Config().Name

	return &NotificationsService{
		app,
	}
}

func (n *NotificationsService) CreateNotification(notifType, title, description string) error {
	err := n.app.DB.CreateNotification(n.app.Ctx, generated.CreateNotificationParams{
		ID:          utils.UuidV7(),
		Type:        notifType,
		Title:       title,
		Description: description,
	})

	beeep.Notify(title, description, n.app.Core.Config().Icon)

	if err != nil {
		return err
	}

	n.app.Core.Event.Emit("notifications:new")
	return nil
}

func (n *NotificationsService) GetNotifications() ([]generated.Notification, error) {
	return n.app.DB.GetNotifications(n.app.Ctx, -1)
}

func (n *NotificationsService) RemoveNotification(id string) error {
	return n.app.DB.RemoveNotificationsById(n.app.Ctx, id)
}

func (n *NotificationsService) RemoveAllNotifications() error {
	return n.app.DB.RemoveAllNotifications(n.app.Ctx)
}

func (n *NotificationsService) ReadNotification(id string) error {
	return n.app.DB.ReadNotification(n.app.Ctx, id)
}

func (n *NotificationsService) ReadAllNotification() error {
	return n.app.DB.ReadAllNotifications(n.app.Ctx)
}
