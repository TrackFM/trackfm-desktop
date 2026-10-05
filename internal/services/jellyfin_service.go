package services

import (
	"context"
	"fmt"
	"strings"
	"time"
	"trackfm/db/generated"
	"trackfm/internal/lib/player"
	"trackfm/internal/utils"

	jellyfin "github.com/sj14/jellyfin-go/api"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type JellyfinProvider struct {
	app      *application.App
	db       *generated.Queries
	secrets  *SecretsService
	task     *TaskService
	settings *SettingsService

	clients map[string]*jellyfin.APIClient

	ctx context.Context
}

func NewJellyfinService(app *application.App, db *generated.Queries, taskService *TaskService, secretsService *SecretsService, settingsService *SettingsService, ctx context.Context) *JellyfinProvider {
	settings, err := settingsService.GetSettings()
	if err != nil {
		panic(err)
	}

	clients := make(map[string]*jellyfin.APIClient)

	for _, u := range settings.Sources {
		if u.Provider == player.Jellyfin {
			token, err := secretsService.GetSecret(u.KeyringKey)
			if err != nil {
				continue
			}

			config := &jellyfin.Configuration{
				Servers:       jellyfin.ServerConfigurations{{URL: u.Url}},
				DefaultHeader: utils.JellyfinDefaultHeader(token),
			}

			client := jellyfin.NewAPIClient(config)
			key := fmt.Sprintf("jellyfin:%s", strings.ToLower(u.Name))
			clients[key] = client
		}
	}

	return &JellyfinProvider{
		app,
		db,
		secretsService,
		taskService,
		settingsService,

		clients,

		ctx,
	}
}

func (j *JellyfinProvider) AddJellyfinServer(name, url, username, password string) error {
	config := &jellyfin.Configuration{
		Servers:       jellyfin.ServerConfigurations{{URL: url}},
		DefaultHeader: utils.JellyfinDefaultHeader(""),
	}

	client := jellyfin.NewAPIClient(config)

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	auth, _, err := client.AuthenticationAPI.
		AuthenticateUserByName(ctx).
		AuthenticateUserByName(jellyfin.AuthenticateUserByName{
			Username: *jellyfin.NewNullableString(&username),
			Pw:       *jellyfin.NewNullableString(&password),
		}).Execute()

	if err != nil {
		return fmt.Errorf("failed to authenticate to jellyfin server")
	}

	if auth.GetAccessToken() == "" {
		return fmt.Errorf("failed to authenticate to jellyfin server")
	}

	key := fmt.Sprintf("jellyfin:%s", strings.ToLower(name))
	token := auth.GetAccessToken()

	if err := j.secrets.SetSecret(key, token); err != nil {
		return err
	}

	settings, err := j.settings.GetSettings()
	if err != nil {
		return err
	}

	settings.Sources = append(settings.Sources, MusicSource{
		Provider:   player.Jellyfin,
		Name:       name,
		Url:        url,
		Username:   username,
		KeyringKey: key,
	})

	if err := j.settings.SetSettings(*settings); err != nil {
		return err
	}

	client.GetConfig().DefaultHeader = utils.JellyfinDefaultHeader(auth.GetAccessToken())
	j.clients[key] = client

	return nil
}

func (j *JellyfinProvider) GetJellyfinServerStatus(name string) bool {
	key := fmt.Sprintf("jellyfin:%s", strings.ToLower(name))

	client, ok := j.clients[key]
	if !ok {
		return false
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	if _, _, err := client.UserAPI.GetCurrentUser(ctx).Execute(); err != nil {
		return false
	}

	return true
}

func (j *JellyfinProvider) GetJellyfinServerAlbums(name string) (string, []jellyfin.BaseItemDto, error) {
	key := fmt.Sprintf("jellyfin:%s", strings.ToLower(name))

	client, ok := j.clients[key]
	if !ok {
		return "", nil, fmt.Errorf("jellyfin api client not found")
	}

	baseUrl, err := client.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return "", nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.LibraryAPI.GetItems(ctx).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS}).
		Execute()

	if err != nil {
		return baseUrl, nil, err
	}

	return baseUrl, res.Items, nil
}

func (j *JellyfinProvider) GetJellyfinServerAlbumTracks(name, albumId string) (string, []jellyfin.BaseItemDto, error) {
	key := fmt.Sprintf("jellyfin:%s", strings.ToLower(name))

	client, ok := j.clients[key]
	if !ok {
		return "", nil, fmt.Errorf("jellyfin api client not found")
	}

	baseUrl, err := client.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return "", nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.LibraryAPI.GetItems(ctx).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		ParentId(albumId).
		SortBy([]jellyfin.ItemSortBy{
			jellyfin.ITEMSORTBY_PARENT_INDEX_NUMBER,
			jellyfin.ITEMSORTBY_INDEX_NUMBER,
		}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS}).
		Execute()

	if err != nil {
		return baseUrl, nil, err
	}

	return baseUrl, res.Items, nil
}
