package services

import (
	"context"
	"log/slog"
	"net/url"
	"strings"
	"trackfm/db/generated"
	"trackfm/internal/lib/db"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type App struct {
	Core    *application.App
	Ctx     context.Context
	DB      *generated.Queries
	Version string

	Secrets       *SecretsService
	Settings      *SettingsService
	Task          *TaskService
	Auth          *AuthService
	Files         *FilesProvider
	Jellyfin      *JellyfinProvider
	Player        *Player
	Notifications *NotificationsService
}

func NewApp(core *application.App, dbSchema []byte) (*App, error) {
	a := &App{
		Core: core,
		Ctx:  core.Context(),
	}

	a.Settings = NewSettingsService(a)

	conn := db.Init(dbSchema)
	a.DB = generated.New(conn)

	a.Secrets = NewSecretsService(a)
	a.Notifications = NewNotificationsService(a)
	a.Task = NewTaskService(a)
	a.Auth = NewAuthService(a)
	a.Files = NewFilesProviderService(a)
	a.Jellyfin = NewJellyfinService(a)
	a.Player = NewPlayerService(a)

	return a, nil
}

func (a *App) AppProtocolHandler(e *application.ApplicationEvent) {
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
	a.Core.Window.Current().Show()
	a.Core.Window.Current().Focus()
	switch parsedUrl.Host {
	case "user":
		a.Auth.HandleAuthCallback(parsedUrl)
	default:
		a.Core.Logger.Warn("undefined action in app protocol event")
	}
}

func (a *App) Systray(window application.Window, icon []byte) {
	systray := a.Core.SystemTray.New()
	systray.SetIcon(icon)
	systray.SetLabel("TrackFM")
	systray.OnClick(func() {
		window.Show()
		window.Focus()
	})
	menu := a.Core.NewMenu()
	menu.Add("Play").OnClick(func(ctx *application.Context) {})
	menu.Add("Pause").OnClick(func(ctx *application.Context) {})
	menu.Add("Skip").OnClick(func(ctx *application.Context) {})
	menu.Add("Exit").OnClick(func(ctx *application.Context) {
		a.Core.Quit()
	})
	systray.SetMenu(menu)
}
