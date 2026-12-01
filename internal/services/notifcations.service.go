package services

import "github.com/wailsapp/wails/v3/pkg/application"

type NotificationsService struct {
	app *application.App
}

func RegisterNotificationsEvents() {
	application.RegisterEvent[application.Void]("notifications:new")
}

func NewNotificationsService(app *application.App) *NotificationsService {
	return &NotificationsService{
		app,
	}
}
