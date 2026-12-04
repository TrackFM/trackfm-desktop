package services

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"
	"trackfm/db/generated"
	"trackfm/internal/lib/player"
	"trackfm/internal/utils"

	jellyfin "github.com/sj14/jellyfin-go/api"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type jellyfinClient struct {
	userId string
	token  string
	api    *jellyfin.APIClient
}

type JellyfinProvider struct {
	app      *application.App
	db       *generated.Queries
	secrets  *SecretsService
	task     *TaskService
	settings *SettingsService

	clientId string
	clients  map[string]*jellyfinClient

	ctx context.Context
}

func NewJellyfinService(app *application.App, db *generated.Queries, taskService *TaskService, secretsService *SecretsService, settingsService *SettingsService, ctx context.Context) *JellyfinProvider {
	settings, err := settingsService.GetSettings()
	if err != nil {
		panic(err)
	}

	clientId := utils.UuidV7()
	clients := make(map[string]*jellyfinClient)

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

			user, _, err := client.UserAPI.GetCurrentUser(ctx).Execute()
			if err != nil {
				continue
			}

			clients[u.KeyringKey] = &jellyfinClient{
				userId: user.GetId(),
				token:  token,
				api:    client,
			}
		}
	}

	return &JellyfinProvider{
		app,
		db,
		secretsService,
		taskService,
		settingsService,

		clientId,
		clients,

		ctx,
	}
}

func (j *JellyfinProvider) getClient(id string) (*jellyfinClient, error) {
	key := fmt.Sprintf("jellyfin:%s", id)

	client, ok := j.clients[key]
	if !ok {
		return nil, fmt.Errorf("jellyfin api client not found")
	}

	return client, nil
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

	key := fmt.Sprintf("jellyfin:%s", auth.GetServerId())
	token := auth.GetAccessToken()

	if err := j.secrets.SetSecret(key, token); err != nil {
		return err
	}

	settings, err := j.settings.GetSettings()
	if err != nil {
		return err
	}

	settings.Sources = append(settings.Sources, MusicSource{
		Id:         auth.GetServerId(),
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
	j.clients[key] = &jellyfinClient{
		userId: *auth.GetUser().Id,
		token:  token,
		api:    client,
	}

	return nil
}

func (j *JellyfinProvider) RemoveJellyfinServer(serverId string) error {
	key := fmt.Sprintf("jellyfin:%s", serverId)

	client, err := j.getClient(serverId)
	if err == nil {

		ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
		defer cancel()

		client.api.SessionAPI.ReportSessionEnded(ctx).Execute()
	}

	j.secrets.DeleteSecret(key)

	if err := j.settings.RemoveSource(serverId); err != nil {
		return err
	}

	return nil
}

func (j *JellyfinProvider) GetJellyfinServerStatus(serverId string) bool {
	client, err := j.getClient(serverId)
	if err != nil {
		return false
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	if _, _, err := client.api.UserAPI.GetCurrentUser(ctx).Execute(); err != nil {
		return false
	}

	return true
}

func (j *JellyfinProvider) getJellyfinServerStats(serverId string) (*player.SourceStats, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	counts, _, err := client.api.LibraryAPI.GetItemCounts(ctx).Execute()
	if err != nil {
		return nil, err
	}

	return &player.SourceStats{
		Albums: int(counts.GetAlbumCount()),
		Tracks: int(counts.GetSongCount()),
	}, nil
}

func (j *JellyfinProvider) getArtistsById(ctx context.Context, client *jellyfinClient) map[string]jellyfin.BaseItemDto {
	m := make(map[string]jellyfin.BaseItemDto)

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ARTIST}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_DATE_CREATED, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()
	if err != nil {
		return m
	}

	for _, a := range res.Items {
		m[a.GetId()] = a
	}

	return m
}

func (j *JellyfinProvider) GetJellyfinServerAlbums(serverId string) ([]player.Album, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	artists := j.getArtistsById(ctx, client)

	return player.JellyfinDataToAlbumWithArtist(baseUrl, res.Items, artists), nil
}

func (j *JellyfinProvider) GetJellyfinLyrics(serverId, trackId string) (*jellyfin.LyricDto, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LyricAPI.GetLyrics(ctx, trackId).Execute()
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (j *JellyfinProvider) GetJellyfinServerRecentAlbums(serverId string) ([]player.Album, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	albums := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		SortBy([]jellyfin.ItemSortBy{jellyfin.ITEMSORTBY_DATE_CREATED}).
		SortOrder([]jellyfin.SortOrder{jellyfin.SORTORDER_DESCENDING}).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	albums.Items = res.Items
	albums.Artists = j.getArtistsById(ctx, client)

	return player.JellyfinDataToAlbumWithArtist(baseUrl, albums.Items, albums.Artists), nil
}

func (j *JellyfinProvider) GetJellyfinServerRecentlyAddedAlbums(serverId string) ([]player.Album, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	albums := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		SortBy([]jellyfin.ItemSortBy{jellyfin.ITEMSORTBY_DATE_CREATED}).
		SortOrder([]jellyfin.SortOrder{jellyfin.SORTORDER_DESCENDING}).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	albums.Items = res.Items
	albums.Artists = j.getArtistsById(ctx, client)

	return player.JellyfinDataToAlbumWithArtist(baseUrl, albums.Items, albums.Artists), nil
}

func (j *JellyfinProvider) GetJellyfinServerMostPlayedTracks(serverId string) (*player.JellyfinItems, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	tracks := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		Recursive(true).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		SortBy([]jellyfin.ItemSortBy{jellyfin.ITEMSORTBY_PLAY_COUNT}).
		SortOrder([]jellyfin.SortOrder{jellyfin.SORTORDER_DESCENDING}).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return tracks, err
	}

	tracks.Items = res.Items
	return tracks, nil
}

func (j *JellyfinProvider) GetJellyfinServerAlbumTracks(serverId, albumId string) (*player.JellyfinItems, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	tracks := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		ParentId(albumId).
		SortBy([]jellyfin.ItemSortBy{
			jellyfin.ITEMSORTBY_PARENT_INDEX_NUMBER,
			jellyfin.ITEMSORTBY_INDEX_NUMBER,
		}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return tracks, err
	}

	tracks.Items = res.Items
	return tracks, nil
}

func (j *JellyfinProvider) GetJellyfinServerTracks(serverId string) ([]player.Track, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	tracks := make([]player.Track, 0, len(res.Items))
	for _, t := range res.Items {
		tracks = append(tracks, player.JellyfinDataToTrack(baseUrl, client.token, t))
	}

	return tracks, nil
}

func (j *JellyfinProvider) GetJellyfinServerArtists(serverId string) (*player.JellyfinItems, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	artists := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ARTIST}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return artists, err
	}

	artists.Items = res.Items
	return artists, nil
}

func (j *JellyfinProvider) GetJellyfinServerArtistsAlbums(serverId, artistMbzid, excludeAlbumId string) (*player.JellyfinItems, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	albums := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ARTIST}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()
	if err != nil {
		return albums, err
	}

	artistId := make([]string, 0, 1)

	for _, a := range res.Items {
		if id := utils.JellyfinProviderId(a, "MusicBrainzArtist"); id != nil && *id == artistMbzid {
			artistId = append(artistId, a.GetId())
			break
		}
	}

	if len(artistId) != 1 {
		return albums, nil
	}

	res, _, err = client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		ArtistIds(artistId).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return albums, err
	}

	for _, item := range res.Items {
		id := utils.JellyfinProviderId(item, "MusicBrainzReleaseGroup")
		if item.GetId() == excludeAlbumId {
			continue
		}
		if id != nil && *id == excludeAlbumId {
			continue
		}
		albums.Items = append(albums.Items, item)
	}

	return albums, nil
}

func (j *JellyfinProvider) GetJellyfinAlbumTracks(serverId, albumId string) ([]player.Track, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	tracksData := &player.JellyfinItems{
		BaseUrl: baseUrl,
		Token:   client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()
	if err != nil {
		return nil, err
	}

	var album *jellyfin.BaseItemDto
	for _, a := range res.Items {
		id := utils.JellyfinProviderId(a, "MusicBrainzReleaseGroup")

		if (id != nil && *id == albumId) || a.GetId() == albumId {
			album = &a
			break
		}
	}
	if album == nil {
		return nil, fmt.Errorf("album not found")
	}

	res, _, err = client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		ParentId(album.GetId()).
		SortBy([]jellyfin.ItemSortBy{
			jellyfin.ITEMSORTBY_PARENT_INDEX_NUMBER,
			jellyfin.ITEMSORTBY_INDEX_NUMBER,
		}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()
	if err != nil {
		return nil, err
	}

	tracksData.Items = res.Items

	tracks := make([]player.Track, 0, len(tracksData.Items))
	for _, t := range tracksData.Items {
		// TODO set ?
		t.ProviderIds["MusicBrainzReleaseGroup"] = utils.JellyfinProviderId(*album, "MusicBrainzReleaseGroup")
		tracks = append(tracks, player.JellyfinDataToTrack(tracksData.BaseUrl, tracksData.Token, t))
	}

	return tracks, nil
}

func (j *JellyfinProvider) GetJellyfinArtist(serverId, artistMbzid string) (*player.Artist, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	artists := &player.JellyfinItems{
		BaseUrl: baseUrl,
		Token:   client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ARTIST}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return &player.Artist{}, err
	}

	artist := new(jellyfin.BaseItemDto)
	for _, a := range res.Items {
		if id := utils.JellyfinProviderId(a, "MusicBrainzArtist"); (id != nil && *id == artistMbzid) || a.GetId() == artistMbzid {
			artist = &a
			break
		}
	}

	artistData := player.JellyfinDataToArtist(artists.BaseUrl, artists.Token, *artist)

	return &artistData, nil
}

func (j *JellyfinProvider) GetJellyfinServersArtists() []player.JellyfinItems {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allArtist = make([]player.JellyfinItems, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			artists, err := j.GetJellyfinServerArtists(id)
			if err != nil {
				return
			}

			mu.Lock()
			allArtist = append(allArtist, *artists)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allArtist
}

func (j *JellyfinProvider) GetJellyfinServersArtist(artistId string) []player.Artist {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allArtist = make([]player.Artist, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			artist, err := j.GetJellyfinArtist(id, artistId)
			if err != nil {
				return
			}

			mu.Lock()
			allArtist = append(allArtist, *artist)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allArtist
}

func (j *JellyfinProvider) GetJellyfinServersAlbums() []player.Album {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allAlbums = make([]player.Album, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			albums, err := j.GetJellyfinServerAlbums(id)
			if err != nil {
				return
			}

			mu.Lock()
			allAlbums = append(allAlbums, albums...)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allAlbums
}

func (j *JellyfinProvider) GetJellyfinServersAlbum(albumId string) []player.Album {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allAlbums = make([]player.Album, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			albums, err := j.GetJellyfinServerAlbums(id)
			if err != nil {
				return
			}

			for _, a := range albums {
				if a.Id == albumId || (a.MbzReleaseGroupId != nil && *a.MbzReleaseGroupId == albumId) {
					mu.Lock()
					allAlbums = append(allAlbums, a)
					mu.Unlock()
					break
				}
			}
		})
	}

	wg.Wait()

	return allAlbums
}

func (j *JellyfinProvider) GetJellyfinServersArtistsAlbums(mbzid, excludedAlbumId string) []player.JellyfinItems {
	var (
		wg             sync.WaitGroup
		mu             sync.Mutex
		allAlbumArtist = make([]player.JellyfinItems, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			artistAlbums, err := j.GetJellyfinServerArtistsAlbums(id, mbzid, excludedAlbumId)
			if err != nil {
				return
			}

			mu.Lock()
			allAlbumArtist = append(allAlbumArtist, *artistAlbums)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allAlbumArtist
}

func (j *JellyfinProvider) GetJellyfinServersRecentlyAddedAlbums() []player.Album {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allAlbums = make([]player.Album, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			albums, err := j.GetJellyfinServerRecentlyAddedAlbums(id)
			if err != nil {
				return
			}

			mu.Lock()
			allAlbums = append(allAlbums, albums...)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allAlbums
}

func (j *JellyfinProvider) SearchJellyfinServer(serverId, search string) (*player.JellyfinItems, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	albums := &player.JellyfinItems{
		BaseUrl:  baseUrl,
		UserId:   client.userId,
		DeviceId: j.clientId,
		Token:    client.token,
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(ctx).
		UserId(client.userId).
		Recursive(true).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM, jellyfin.BASEITEMKIND_AUDIO, jellyfin.BASEITEMKIND_MUSIC_ARTIST}).
		SortOrder([]jellyfin.SortOrder{jellyfin.SORTORDER_DESCENDING}).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		SearchTerm(search).
		Execute()

	if err != nil {
		return albums, err
	}

	albums.Items = res.Items
	return albums, nil
}

func (j *JellyfinProvider) SearchJellyfinServers(search string) []player.JellyfinItems {
	var (
		wg      sync.WaitGroup
		mu      sync.Mutex
		results = make([]player.JellyfinItems, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			result, err := j.SearchJellyfinServer(id, search)
			if err != nil {
				return
			}

			mu.Lock()
			results = append(results, *result)
			mu.Unlock()
		})
	}

	wg.Wait()

	return results
}

func (j *JellyfinProvider) GetJellyfinServersMostPlayedTracks() []player.JellyfinItems {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allAlbums = make([]player.JellyfinItems, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			albums, err := j.GetJellyfinServerMostPlayedTracks(id)
			if err != nil {
				return
			}

			mu.Lock()
			allAlbums = append(allAlbums, *albums)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allAlbums
}

func (j *JellyfinProvider) GetJellyfinServersTracks() []player.Track {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allTracks = make([]player.Track, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			tracks, err := j.GetJellyfinServerTracks(id)
			if err != nil {
				return
			}

			mu.Lock()
			allTracks = append(allTracks, tracks...)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allTracks
}

func (j *JellyfinProvider) GetJellyfinServersRecentAlbums() []player.Album {
	var (
		wg        sync.WaitGroup
		mu        sync.Mutex
		allAlbums = make([]player.Album, 0, len(j.clients))
	)

	for key := range j.clients {
		id, _ := strings.CutPrefix(key, "jellyfin:")

		wg.Go(func() {
			albums, err := j.GetJellyfinServerRecentAlbums(id)
			if err != nil {
				return
			}

			mu.Lock()
			allAlbums = append(allAlbums, albums...)
			mu.Unlock()
		})
	}

	wg.Wait()

	return allAlbums
}

func (j *JellyfinProvider) ReportPlaybackStart(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	startInfo := jellyfin.NewPlaybackStartInfo()
	startInfo.SetItemId(data.ItemId)
	startInfo.SetMediaSourceId(data.ItemId)
	startInfo.SetPlaySessionId(data.SessionId)
	startInfo.SetPositionTicks(0)
	startInfo.SetCanSeek(true)
	startInfo.SetIsPaused(false)
	startInfo.SetIsMuted(false)
	startInfo.SetPlayMethod(jellyfin.PLAYMETHOD_DIRECT_STREAM)

	client.api.SessionAPI.ReportPlaybackStart(ctx).PlaybackStartInfo(*startInfo).Execute()
}

func (j *JellyfinProvider) ReportPlaybackProgress(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	playbackInfo := jellyfin.NewPlaybackProgressInfo()
	playbackInfo.SetItemId(data.ItemId)
	playbackInfo.SetMediaSourceId(data.ItemId)
	playbackInfo.SetPlaySessionId(data.SessionId)
	playbackInfo.SetPlayMethod(jellyfin.PLAYMETHOD_DIRECT_STREAM)
	if data.Paused != nil {
		playbackInfo.SetIsPaused(*data.Paused)
	}
	if data.Progress != nil {
		playbackInfo.SetPositionTicks(int64(*data.Progress * 10_000_000))
	}

	client.api.SessionAPI.ReportPlaybackProgress(ctx).PlaybackProgressInfo(*playbackInfo).Execute()
}

func (j *JellyfinProvider) ReportPlaybackStopped(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	ctx, cancel := context.WithTimeout(j.ctx, 5*time.Second)
	defer cancel()

	stopInfo := jellyfin.NewPlaybackStopInfo()
	stopInfo.SetItemId(data.ItemId)
	stopInfo.SetMediaSourceId(data.ItemId)
	stopInfo.SetPlaySessionId(data.SessionId)
	if data.Progress != nil {
		stopInfo.SetPositionTicks(int64(*data.Progress * 10_000_000))
	}

	client.api.SessionAPI.ReportPlaybackStopped(ctx).PlaybackStopInfo(*stopInfo).Execute()
}
