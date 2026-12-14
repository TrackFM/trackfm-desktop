package services

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"time"
	"trackfm/internal/lib/db"
	"trackfm/internal/lib/library"
	"trackfm/internal/lib/player"
	jellyfinSource "trackfm/internal/lib/sources/jellyfin"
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
	app *App

	clientId string
	clients  map[string]*jellyfinClient
}

func RegisterJellyfinProviderEvents() {
	application.RegisterEvent[string]("indexing:jellyfin:ended")
}

func NewJellyfinService(app *App) *JellyfinProvider {
	Settings, err := app.Settings.GetSettings()
	if err != nil {
		panic(err)
	}

	clientId := utils.UuidV7()
	clients := make(map[string]*jellyfinClient)

	for _, u := range Settings.Sources {
		if u.Provider == player.Jellyfin {
			token, err := app.Secrets.GetSecret(u.KeyringKey)
			if err != nil {
				continue
			}

			config := &jellyfin.Configuration{
				Servers:       jellyfin.ServerConfigurations{{URL: u.Url}},
				DefaultHeader: utils.JellyfinDefaultHeader(token),
			}

			client := jellyfin.NewAPIClient(config)

			user, _, err := client.UserAPI.GetCurrentUser(app.Ctx).Execute()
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

		clientId,
		clients,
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

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
	defer cancel()

	auth, _, err := client.AuthenticationAPI.
		AuthenticateUserByName(Ctx).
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

	if err := j.app.Secrets.SetSecret(key, token); err != nil {
		return err
	}

	Settings, err := j.app.Settings.GetSettings()
	if err != nil {
		return err
	}

	Settings.Sources = append(Settings.Sources, MusicSource{
		Id:         auth.GetServerId(),
		Provider:   player.Jellyfin,
		Name:       name,
		Url:        url,
		Username:   username,
		KeyringKey: key,
	})
	if err := j.app.Settings.SetSettings(*Settings); err != nil {
		return err
	}

	client.GetConfig().DefaultHeader = utils.JellyfinDefaultHeader(auth.GetAccessToken())
	j.clients[key] = &jellyfinClient{
		userId: *auth.GetUser().Id,
		token:  token,
		api:    client,
	}

	serverId := auth.GetServerId()
	go j.SyncJellyfin(serverId, name)

	return nil
}

func (j *JellyfinProvider) RemoveJellyfinServer(serverId string) error {
	key := fmt.Sprintf("jellyfin:%s", serverId)

	client, err := j.getClient(serverId)
	if err == nil {
		Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
		defer cancel()

		client.api.SessionAPI.ReportSessionEnded(Ctx).Execute()
	}

	delete(j.clients, key)
	j.app.Secrets.DeleteSecret(key)

	if err := j.app.Settings.RemoveSource(serverId); err != nil {
		return err
	}

	if err := j.app.DB.RemoveTracksFromSource(j.app.Ctx, serverId); err != nil {
		return err
	}
	if err := j.app.DB.RemoveAlbumsFromSource(j.app.Ctx, serverId); err != nil {
		return err
	}

	return j.app.DB.RemoveArtists(j.app.Ctx)
}

func (j *JellyfinProvider) GetJellyfinServerStatus(serverId string) bool {
	client, err := j.getClient(serverId)
	if err != nil {
		return false
	}

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
	defer cancel()

	if _, _, err := client.api.UserAPI.GetCurrentUser(Ctx).Execute(); err != nil {
		return false
	}

	return true
}

func (j *JellyfinProvider) getJellyfinServerStats(serverId string) (*player.SourceStats, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
	defer cancel()

	counts, _, err := client.api.LibraryAPI.GetItemCounts(Ctx).Execute()
	if err != nil {
		return nil, err
	}

	return &player.SourceStats{
		Albums: int(counts.GetAlbumCount()),
		Tracks: int(counts.GetSongCount()),
	}, nil
}

func getJellyfinServerAlbums(client *jellyfinClient, appCtx context.Context) ([]jellyfin.BaseItemDto, error) {
	Ctx, cancel := context.WithTimeout(appCtx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(Ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_MUSIC_ALBUM}).
		Recursive(true).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	return res.Items, err
}

func getJellyfinServerAlbumTrack(client *jellyfinClient, appCtx context.Context, albumId string) ([]jellyfin.BaseItemDto, error) {
	Ctx, cancel := context.WithTimeout(appCtx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(Ctx).
		UserId(client.userId).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		ParentId(albumId).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Execute()

	if err != nil {
		return nil, err
	}

	return res.Items, err
}

func getJellyfinServerArtist(client *jellyfinClient, appCtx context.Context, artistId string) (*jellyfin.BaseItemDto, error) {
	Ctx, cancel := context.WithTimeout(appCtx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItem(Ctx, artistId).
		UserId(client.userId).
		Execute()

	if err != nil {
		return nil, err
	}

	return res, err
}

func getJellyfinLyrics(client *jellyfinClient, appCtx context.Context, trackId string) (*jellyfin.LyricDto, error) {
	Ctx, cancel := context.WithTimeout(appCtx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LyricAPI.GetLyrics(Ctx, trackId).Execute()
	if err != nil {
		return nil, err
	}

	return res, nil
}

func (j *JellyfinProvider) getArtists(client *jellyfinClient, base []jellyfin.NameGuidPair, known map[string]jellyfin.BaseItemDto) {
	for _, ref := range base {
		if _, ok := known[ref.GetId()]; ok {
			continue
		}

		artist, err := getJellyfinServerArtist(client, j.app.Ctx, ref.GetId())
		if err != nil {
			continue
		}
		known[ref.GetId()] = *artist
	}
}

func (j *JellyfinProvider) SyncJellyfin(serverId, name string) error {
	client, err := j.getClient(serverId)
	if err != nil {
		return err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return err
	}

	jellyfinAlbums, err := getJellyfinServerAlbums(client, j.app.Ctx)
	if err != nil {
		return fmt.Errorf("failed to fetch jellyfin albums: %w", err)
	}

	artists := make(map[string]jellyfin.BaseItemDto)

	// TODO not safe with more than one worker, create a cache servcie that is conccurency safe ? maybe overkill
	Tasks := j.app.Task.NewTaskGroup(utils.UuidV7(), fmt.Sprintf("Indexing %s jellyfin server", name), 1)
	j.app.Task.Start(Tasks)

	for _, a := range jellyfinAlbums {
		Task := &Task{
			Id:    utils.UuidV7(),
			Label: fmt.Sprintf("Indexing album %s", a.GetName()),
			Fn: func() error {
				jellyfinTracks, err := getJellyfinServerAlbumTrack(client, j.app.Ctx, a.GetId())
				if err != nil {
					return err
				}
				if len(jellyfinTracks) == 0 {
					return nil
				}

				j.getArtists(client, a.AlbumArtists, artists)
				album := jellyfinSource.ToAlbum(serverId, baseUrl, a, artists)
				album.TracksCount = len(jellyfinTracks)
				album.Tracks = make([]*library.AlbumTrack, 0, len(jellyfinTracks))

				for _, t := range jellyfinTracks {
					j.getArtists(client, t.ArtistItems, artists)

					if len(t.ArtistItems) == 0 {
						j.getArtists(client, t.AlbumArtists, artists)
					}
					track := jellyfinSource.ToTrack(serverId, baseUrl, t, artists)

					if hasLyrics, ok := t.GetHasLyricsOk(); !ok || hasLyrics == nil || *hasLyrics {
						if lyrics, err := getJellyfinLyrics(client, j.app.Ctx, t.GetId()); err == nil {
							track.Lyrics.Plain, track.Lyrics.Synced = jellyfinSource.BuildLyricsStrings(lyrics.GetLyrics())
						}
					}

					album.Tracks = append(album.Tracks, track)
				}

				if err := j.saveAlbumToDb(album); err != nil {
					return err
				}
				return nil
			},
		}
		j.app.Task.QueueTask(Tasks, Task)
	}
	j.app.Task.Close(Tasks)

	go func() {
		Tasks.wg.Wait()
		j.app.Core.Event.Emit("indexing:jellyfin:ended", serverId)
		// j.notifications.CreateNotification("scan", "Scan Finished", fmt.Sprintf("Scan of folder %s ended", folderPath))
	}()

	return nil
}

func (j *JellyfinProvider) saveAlbumToDb(data *library.AlbumData) error {
	id, err := db.UpsertAlbum(j.app.DB, j.app.Ctx, data)
	if err != nil {
		return err
	}

	return db.UpsertTracks(j.app.DB, j.app.Ctx, id, data.Tracks)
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

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
	defer cancel()

	res, _, err := client.api.LibraryAPI.GetItems(Ctx).
		UserId(client.userId).
		Recursive(true).
		IncludeItemTypes([]jellyfin.BaseItemKind{jellyfin.BASEITEMKIND_AUDIO}).
		SortBy([]jellyfin.ItemSortBy{jellyfin.ITEMSORTBY_PLAY_COUNT}).
		SortOrder([]jellyfin.SortOrder{jellyfin.SORTORDER_DESCENDING}).
		Fields([]jellyfin.ItemFields{jellyfin.ITEMFIELDS_PROVIDER_IDS, jellyfin.ITEMFIELDS_MEDIA_STREAMS, jellyfin.ITEMFIELDS_MEDIA_SOURCES, jellyfin.ITEMFIELDS_DATE_CREATED}).
		Limit(50).
		Execute()

	if err != nil {
		return tracks, err
	}

	tracks.Items = res.Items
	return tracks, nil
}

func (j *JellyfinProvider) getAudioStream(Ctx context.Context, serverId, trackId, rangeHdr, ifRange string) (*http.Response, error) {
	client, err := j.getClient(serverId)
	if err != nil {
		return nil, err
	}

	baseUrl, err := client.api.GetConfig().ServerURL(0, map[string]string{})
	if err != nil {
		return nil, err
	}

	item := jellyfin.NewBaseItemDto()
	item.SetId(trackId)

	url := utils.ItemUrl(baseUrl, client.token, *item)
	httpClient := &http.Client{}

	req, err := http.NewRequestWithContext(Ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}

	for k, v := range client.api.GetConfig().DefaultHeader {
		req.Header.Set(k, v)
	}

	req.Header.Set("Accept-Encoding", "identity")
	if rangeHdr != "" {
		req.Header.Set("Range", rangeHdr)
	}

	if ifRange != "" {
		req.Header.Set("If-Range", ifRange)
	}

	return httpClient.Do(req)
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

// PLAYBACK REPORTS

func (j *JellyfinProvider) ReportPlaybackStart(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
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

	client.api.SessionAPI.ReportPlaybackStart(Ctx).PlaybackStartInfo(*startInfo).Execute()
}

func (j *JellyfinProvider) ReportPlaybackProgress(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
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

	client.api.SessionAPI.ReportPlaybackProgress(Ctx).PlaybackProgressInfo(*playbackInfo).Execute()
}

func (j *JellyfinProvider) ReportPlaybackStopped(data JellyfinPlaybackData) {
	client, err := j.getClient(data.ServerId)
	if err != nil {
		return
	}

	Ctx, cancel := context.WithTimeout(j.app.Ctx, 5*time.Second)
	defer cancel()

	stopInfo := jellyfin.NewPlaybackStopInfo()
	stopInfo.SetItemId(data.ItemId)
	stopInfo.SetMediaSourceId(data.ItemId)
	stopInfo.SetPlaySessionId(data.SessionId)
	if data.Progress != nil {
		stopInfo.SetPositionTicks(int64(*data.Progress * 10_000_000))
	}

	client.api.SessionAPI.ReportPlaybackStopped(Ctx).PlaybackStopInfo(*stopInfo).Execute()
}
