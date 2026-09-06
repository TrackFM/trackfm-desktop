package main

import (
	"context"
	"database/sql"
	"embed"
	"fmt"
	"log/slog"
	"net/url"
	"os"
	"strings"
	"trackfm/db/generated"
	"trackfm/internal/services"

	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
	wailsEvents "github.com/wailsapp/wails/v3/pkg/events"

	_ "modernc.org/sqlite"
)

// Wails uses Go's `embed` package to embed the frontend files into the binary.
// Any files in the frontend/dist folder will be embedded into the binary and
// made available to the frontend.
// See https://pkg.go.dev/embed for more information.

type App struct {
	core          *application.App
	secrets       *services.SecretsService
	settings      *services.SettingsService
	auth          *services.AuthService
	filesProvider *services.FilesProvider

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

func init() {
	services.RegisterSecretsEvents()
	services.RegisterSettingsEvents()
	services.RegisterFilesProviderEvents()
}

func main() {
	trackfmApp := &App{
		env: AppEnv,
		ctx: context.Background(),
	}

	configDir, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}

	dbString := fmt.Sprintf("file:%s/trackfm/trackfm.db", configDir)
	db, err := sql.Open("sqlite", dbString)
	if err != nil {
		log.Fatal(err)
	}
	db.Exec("PRAGMA foreign_keys = ON;")
	defer db.Close()

	if _, err := db.Exec(string(dbSchema)); err != nil {
		log.Fatal(err)
	}

	trackfmApp.db = generated.New(db)

	app := application.New(application.Options{
		Name:        "TrackFM",
		Description: "Your Handy Music Player",
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID:               "app.trackfm",
			OnSecondInstanceLaunch: trackfmApp.OnSecondInstanceLaunch,
		},
	})

	trackfmApp.core = app
	trackfmApp.secrets = services.NewSecretsService(trackfmApp.core)
	trackfmApp.settings = services.NewSettingsService(trackfmApp.core)
	trackfmApp.auth = services.NewAuthService(trackfmApp.core, trackfmApp.secrets)
	trackfmApp.filesProvider = services.NewFilesProviderService(trackfmApp.core, trackfmApp.db, trackfmApp.settings, trackfmApp.ctx)

	services := []application.Service{
		application.NewService(trackfmApp.secrets),
		application.NewService(trackfmApp.settings),
		application.NewService(trackfmApp.auth),
		application.NewService(trackfmApp.filesProvider),
	}

	for _, s := range services {
		app.RegisterService(s)
	}

	app.Event.OnApplicationEvent(wailsEvents.Common.ApplicationLaunchedWithUrl, func(e *application.ApplicationEvent) {
		trackfmApp.appProtocolHandler(e)
	})

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "Window 1",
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
	})

	trackfmApp.test()

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}

func (a *App) test() {
	fmt.Println(a.env)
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
