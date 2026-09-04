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
	"github.com/wailsapp/wails/v3/pkg/events"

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
	// Register a custom event whose associated data type is string.
	// This is not required, but the binding generator will pick up registered events
	// and provide a strongly typed JS/TS API for them.

	// secrets service
	application.RegisterEvent[string]("secret:set")
	application.RegisterEvent[string]("secret:deleted")

	// settings service
	application.RegisterEvent[services.SettingsData]("settings:updated")
}

// main function serves as the application's entry point. It initializes the application, creates a window,
// and starts a goroutine that emits a time-based event every second. It subsequently runs the application and
// logs any error that might occur.
func main() {
	trackfmApp := &App{
		env: AppEnv,
		ctx: context.Background(),
	}

	configDir, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}

	dbString := fmt.Sprintf("file:%s/trackfm.db", configDir)
	if trackfmApp.env == "dev" {
		dbString = "file:trackfm.db"
	}

	db, err := sql.Open("sqlite", dbString)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if _, err := db.Exec(string(dbSchema)); err != nil {
		log.Fatal(err)
	}

	trackfmApp.db = generated.New(db)

	// Create a new Wails application by providing the necessary options.
	// Variables 'Name' and 'Description' are for application metadata.
	// 'Assets' configures the asset server with the 'FS' variable pointing to the frontend files.
	// 'Bind' is a list of Go struct instances. The frontend has access to the methods of these instances.
	// 'Mac' options tailor the application when running an macOS.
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
	trackfmApp.filesProvider = services.NewFilesProviderService(trackfmApp.core, trackfmApp.db, trackfmApp.settings)

	services := []application.Service{
		application.NewService(trackfmApp.secrets),
		application.NewService(trackfmApp.settings),
		application.NewService(trackfmApp.auth),
		application.NewService(trackfmApp.filesProvider),
	}

	for _, s := range services {
		app.RegisterService(s)
	}

	app.Event.OnApplicationEvent(events.Common.ApplicationLaunchedWithUrl, func(e *application.ApplicationEvent) {
		trackfmApp.appProtocolHandler(e)
	})

	// Create a new window with the necessary options.
	// 'Title' is the title of the window.
	// 'Mac' options tailor the window when running on macOS.
	// 'BackgroundColour' is the background colour of the window.
	// 'URL' is the URL that will be loaded into the webview.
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
