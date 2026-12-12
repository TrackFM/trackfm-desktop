package main

import (
	"context"
	"embed"
	"log/slog"
	"net/url"
	"path/filepath"
	"strings"
	"trackfm/db/generated"
	"trackfm/internal/lib/db"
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

type App struct {
	core             *application.App
	secrets          *services.SecretsService
	settings         *services.SettingsService
	task             *services.TaskService
	auth             *services.AuthService
	filesProvider    *services.FilesProvider
	jellyfinProvider *services.JellyfinProvider
	player           *services.Player
	notifcations     *services.NotificationsService

	db *generated.Queries

	env string
	ctx context.Context
}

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
	canQuit := false

	trackfmApp := &App{
		ctx: context.Background(),
	}

	app := application.New(application.Options{
		Name:        "TrackFM",
		Description: "Your Handy Music Player",
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID:               "app.trackfm",
			OnSecondInstanceLaunch: trackfmApp.OnSecondInstanceLaunch,
		},
		ShouldQuit: func() bool {
			if canQuit {
				return true
			}

			trackfmApp.core.Event.Emit("app:will-shutdown")
			return false
		},
	})

	unsub := app.Event.On("app:can-shutdown", func(event *application.CustomEvent) {
		canQuit = true
		app.Quit()
	})
	defer unsub()

	trackfmApp.core = app
	//init settings first to create config dir
	trackfmApp.settings = services.NewSettingsService(trackfmApp.core)

	db := db.Init(dbSchema)
	defer db.Close()

	trackfmApp.db = generated.New(db)

	// TODO: pass trackfm object to services insterad simpler
	trackfmApp.secrets = services.NewSecretsService(trackfmApp.core)
	trackfmApp.notifcations = services.NewNotificationsService(trackfmApp.core, trackfmApp.db, trackfmApp.ctx)
	trackfmApp.task = services.NewTaskService(trackfmApp.core, trackfmApp.ctx)
	trackfmApp.auth = services.NewAuthService(trackfmApp.core, trackfmApp.secrets)
	trackfmApp.filesProvider = services.NewFilesProviderService(trackfmApp.core, trackfmApp.db, trackfmApp.task, trackfmApp.settings, trackfmApp.notifcations, trackfmApp.ctx)
	trackfmApp.jellyfinProvider = services.NewJellyfinService(trackfmApp.core, trackfmApp.db, trackfmApp.task, trackfmApp.secrets, trackfmApp.settings, trackfmApp.ctx)
	trackfmApp.player = services.NewPlayerService(trackfmApp.core, trackfmApp.db, trackfmApp.settings, trackfmApp.jellyfinProvider, trackfmApp.ctx)

	appServices := []application.Service{
		application.NewService(trackfmApp.secrets),
		application.NewService(trackfmApp.notifcations),
		application.NewService(trackfmApp.settings),
		application.NewService(trackfmApp.auth),
		application.NewService(trackfmApp.filesProvider),
		application.NewService(trackfmApp.jellyfinProvider),
		application.NewService(trackfmApp.player),
	}

	for _, s := range appServices {
		app.RegisterService(s)
	}

	app.Event.OnApplicationEvent(wailsEvents.Common.ApplicationLaunchedWithUrl, func(e *application.ApplicationEvent) {
		trackfmApp.appProtocolHandler(e)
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

	systray := app.SystemTray.New()
	systray.SetIcon(icon)
	systray.SetLabel("TrackFM")
	systray.OnClick(func() {
		window.Show()
		window.Focus()
	})
	menu := app.NewMenu()
	menu.Add("Play").OnClick(func(ctx *application.Context) {})
	menu.Add("Pause").OnClick(func(ctx *application.Context) {})
	menu.Add("Skip").OnClick(func(ctx *application.Context) {})
	menu.Add("Exit").OnClick(func(ctx *application.Context) {
		app.Quit()
	})
	systray.SetMenu(menu)

	go trackfmApp.player.Serve()

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}

func (a *App) appProtocolHandler(e *application.ApplicationEvent) {
	eventUrl := e.Context().URL()
	app := application.Get()

	parsedUrl, err := url.Parse(eventUrl)
	if err != nil {
		app.Logger.Error("Failed to parse URL:", slog.Any("error", err))
		return
	}

	a.routeProtocolUrl(parsedUrl)
}

func (a *App) OnSecondInstanceLaunch(data application.SecondInstanceData) {
	for _, arg := range data.Args {
		if strings.HasPrefix(arg, "trackfm://") {
			parsedUrl, err := url.Parse(arg)
			if err != nil {
				continue
			}
			a.routeProtocolUrl(parsedUrl)
		}
	}
}

func (a *App) routeProtocolUrl(parsedUrl *url.URL) {
	a.core.Window.Current().Show()
	a.core.Window.Current().Focus()
	switch parsedUrl.Host {
	case "user":
		a.auth.HandleAuthCallback(parsedUrl)
	default:
		a.core.Logger.Warn("undefined action in app protocol event")
	}
}
