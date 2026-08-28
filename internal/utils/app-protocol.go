package utils

import (
	"log/slog"
	"net/url"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func AppProtoclHandler(e *application.ApplicationEvent) {
	eventUrl := e.Context().URL()
	app := application.Get()

	parsedUrl, err := url.Parse(eventUrl)
	if err != nil {
		app.Logger.Error("Failed to parse URL:", slog.Any("error", err))
		return
	}

	switch parsedUrl.Host {
	case "user":
	default:
		app.Logger.Warn("undefined action in app protocol event")
	}
}
