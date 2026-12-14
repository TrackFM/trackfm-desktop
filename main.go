package main

import (
	"embed"
	"path/filepath"
	"trackfm/internal/services"

	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
	wailsEvents "github.com/wailsapp/wails/v3/pkg/events"
)

// Wails uses Go's `embed` package to embed the frontend files into the binary.
// Any files in the frontend/dist folder will be embedded into the binary and
// made available to the frontend.
// See https://pkg.go.dev/embed for more information.

//go:embed all:frontend/dist
var assets embed.FS

//go:embed assets/icon.png
var icon []byte

//go:embed db/schema.sql
var dbSchema []byte

var version string

func init() {
	application.RegisterEvent[application.Void]("app:can-shutdown")
	application.RegisterEvent[application.Void]("app:will-shutdown")

	services.RegisterSecretsEvents()
	services.RegisterSettingsEvents()
	services.RegisterFilesProviderEvents()
	services.RegisterPlayerEvents()
}

func main() {
	trackfmApp := new(services.App)

	canQuit := false

	app := application.New(application.Options{
		Name:        "TrackFM",
		Description: "Your Handy Music Player",
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID:               "app.trackfm",
			OnSecondInstanceLaunch: trackfmApp.OnSecondInstanceLaunch,
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		ShouldQuit: func() bool {
			if canQuit {
				return true
			}
			trackfmApp.Core.Event.Emit("app:will-shutdown")
			return false
		},
	})

	trackfmApp, err := services.NewApp(app, dbSchema)
	if err != nil {
		log.Fatal(err)
	}

	unsub := app.Event.On("app:can-shutdown", func(event *application.CustomEvent) {
		canQuit = true
		app.Quit()
	})
	defer unsub()

	appServices := []application.Service{
		application.NewService(trackfmApp.Secrets),
		application.NewService(trackfmApp.Notifications),
		application.NewService(trackfmApp.Settings),
		application.NewService(trackfmApp.Auth),
		application.NewService(trackfmApp.Files),
		application.NewService(trackfmApp.Jellyfin),
		application.NewService(trackfmApp.Player),
	}

	for _, s := range appServices {
		app.RegisterService(s)
	}

	app.Event.OnApplicationEvent(wailsEvents.Common.ApplicationLaunchedWithUrl, func(e *application.ApplicationEvent) {
		trackfmApp.AppProtocolHandler(e)
	})

	window := app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "TrackFM",
		// Window sized to the golden ratio (1000 / 618 ≈ 1.618).
		Width:  1000,
		Height: 618,
		Mac: application.MacWindow{
			InvisibleTitleBarHeight: 50,
			Backdrop:                application.MacBackdropTranslucent,
			TitleBar:                application.MacTitleBarHiddenInset,
		},
		BackgroundColour: application.NewRGB(23, 23, 23),
		URL:              "/",
		EnableFileDrop:   true,
	})

	window.RegisterHook(events.Common.WindowClosing, func(e *application.WindowEvent) {
		window.Hide()
		e.Cancel()
	})

	window.OnWindowEvent(events.Common.WindowFilesDropped, func(event *application.WindowEvent) {
		files := event.Context().DroppedFiles()
		details := event.Context().DropTargetDetails()

		filesList := make([]services.FileDropped, 0, len(files))

		for _, f := range files {
			filesList = append(filesList, services.FileDropped{
				Path: f,
				Base: filepath.Base(f),
			})
		}

		app.Event.Emit("files:dropped", services.FileDropsEventData{
			TargetId: details.ElementID,
			Files:    filesList,
		})
	})

	trackfmApp.Systray(window, icon)

	go trackfmApp.Player.Serve()

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
