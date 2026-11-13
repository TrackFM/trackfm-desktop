package player

import (
	"encoding/json"
	"fmt"
	"strings"

	"trackfm/db/generated"
	"trackfm/internal/utils"

	"github.com/sj14/jellyfin-go/api"
	jellyfin "github.com/sj14/jellyfin-go/api"
)

func parseArtistsJSON(playerBaseUrl, raw string) []Artist {
	if raw == "" {
		return nil
	}

	var artists []Artist

	if err := json.Unmarshal([]byte(raw), &artists); err != nil {
		return nil
	}

	for i := range artists {
		a := &artists[i]
		a.SavedPrimary = utils.ImgFromCache(playerBaseUrl, a.SavedPrimary)
		a.SavedLogo = utils.ImgFromCache(playerBaseUrl, a.SavedLogo)
		a.SavedFanart = utils.ImgFromCache(playerBaseUrl, a.SavedFanart)
	}

	return artists
}

func parseTracksJSON(playerBaseUrl, raw string) []Track {
	if raw == "" {
		return nil
	}

	var refs []trackDB

	if err := json.Unmarshal([]byte(raw), &refs); err != nil {
		return nil
	}

	tracks := make([]Track, 0, len(refs))

	for _, r := range refs {
		thumbnail := ""
		if r.SavedThumbnail != nil && *r.SavedThumbnail != "" {
			thumbnail = utils.PlayerImage(playerBaseUrl, *r.SavedThumbnail)
		}

		for i := range r.Artists {
			a := &r.Artists[i]
			a.SavedPrimary = utils.ImgFromCache(playerBaseUrl, a.SavedPrimary)
			a.SavedLogo = utils.ImgFromCache(playerBaseUrl, a.SavedLogo)
			a.SavedFanart = utils.ImgFromCache(playerBaseUrl, a.SavedFanart)
		}

		tracks = append(tracks, Track{
			Id:         r.Id,
			MbzId:      r.MbzId,
			Title:      r.Title,
			AlbumId:    r.AlbumId,
			AlbumTitle: r.AlbumTitle,
			Duration:   r.DurationMs,
			Artists:    r.Artists,
			DiscNo:     r.DiscNo,
			TrackNo:    r.TrackNo,

			PlayCount:  r.PlayCount,
			Image:      r.ThumbnailUrl,
			SavedImage: &thumbnail,

			Source: Source{
				Id:   r.SrcId,
				Type: Files,
				Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, r.Id),
				Uri:  &r.Path,
			},

			Specs: &TrackSpec{
				BitRate:    r.Bitrate,
				SampleRate: r.SampleRate,
				Channels:   r.Channels,
				Format:     r.Format,
			},
		})
	}

	return tracks
}

func AlbumFromRow(playerBaseUrl string, thumbnail bool, row generated.AlbumWithArtist) Album {
	img := row.SavedCover
	if thumbnail {
		img = row.SavedThumbnail
	}

	cover := ""
	if img != nil && *img != "" {
		cover = utils.PlayerImage(playerBaseUrl, *img)
	}

	return Album{
		Source: Source{
			Id:   row.Srcid,
			Type: Files,
			Uri:  &row.Path,
		},

		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(playerBaseUrl, row.Artists),
		ReleaseDate: row.ReleasedDate,
		PlayCount:   row.PlayCount,
		Image:       row.CoverUrl,
		SavedImage:  &cover,
	}
}

func AlbumsFromRows(playerBaseUrl string, rows []generated.AlbumWithArtist) []Album {
	albums := make([]Album, 0, len(rows))

	for _, row := range rows {
		albums = append(albums, AlbumFromRow(playerBaseUrl, true, row))
	}

	return albums
}

func AlbumWithTracksFromRow(playerBaseUrl string, row generated.GetAlbumByIdRow) Album {
	cover := row.CoverUrl
	if row.SavedCover != nil && *row.SavedCover != "" {
		cover = utils.PlayerImage(playerBaseUrl, *row.SavedCover)
	}

	return Album{
		Source: Source{
			Id:   row.Srcid,
			Type: Files,
			Uri:  &row.Path,
		},

		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(playerBaseUrl, row.Artists),
		Tracks:      parseTracksJSON(playerBaseUrl, row.Tracks),
		ReleaseDate: row.ReleasedDate,
		PlayCount:   row.PlayCount,
		Image:       row.CoverUrl,
		SavedImage:  &cover,
	}
}

func AlbumsWithTracksFromRows(playerBaseUrl string, rows []generated.GetAlbumByIdRow) []Album {
	albums := make([]Album, 0, len(rows))

	for _, row := range rows {
		albums = append(albums, AlbumWithTracksFromRow(playerBaseUrl, row))
	}

	return albums
}

func ItemToSearchItem(playerBaseUrl string, row generated.SearchItemsRow) SearchItem {
	image := row.ImageUrl
	if !strings.Contains(row.ImageUrl, "/") {
		image = utils.PlayerImage(playerBaseUrl, row.ImageUrl)
	}

	var itemType SearchItemType
	switch row.ItemType {
	case "album":
		itemType = AlbumItem
	case "track":
		itemType = TrackItem
	case "artist":
		itemType = ArtistItem
	}

	return SearchItem{
		Source: Source{
			Type: Files,
			// Uri: , only if track
		},
		Type:        itemType,
		Id:          row.ItemID,
		Title:       row.Title,
		ImageUrl:    image,
		ArtistNames: &row.ArtistNames,
		AlbumID:     row.AlbumID,
	}
}

func TrackFromRow(playerBaseUrl string, row generated.GetMostPlayedTracksRow) Track {
	thumbnail := new(string)
	if row.SavedThumbnail != nil && *row.SavedThumbnail != "" {
		url := utils.PlayerImage(playerBaseUrl, *row.SavedThumbnail)
		thumbnail = &url
	}

	return Track{
		Id:         row.ID,
		MbzId:      row.Mbzid,
		Title:      row.Title,
		AlbumId:    row.AlbumID,
		AlbumTitle: row.AlbumTitle,
		Duration:   row.DurationMs,
		Artists:    parseArtistsJSON(playerBaseUrl, row.Artists),
		DiscNo:     row.DiscNo,
		TrackNo:    row.TrackNo,

		PlayCount:  row.PlayCount,
		Image:      row.ThumbnailUrl,
		SavedImage: thumbnail,

		Source: Source{
			Id:   row.Srcid,
			Type: Files,
			Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, row.ID),
			Uri:  &row.Path,
		},

		Specs: &TrackSpec{
			BitRate:    row.Bitrate,
			SampleRate: row.SampleRate,
			Channels:   row.Channels,
			Format:     row.Format,
		},
	}
}

func ArtistFromRow(playerBaseUrl string, row generated.Artist) Artist {
	primary := new(string)
	if row.SavedPrimary != nil && *row.SavedPrimary != "" {
		url := utils.PlayerImage(playerBaseUrl, *row.SavedPrimary)
		primary = &url
	}

	logo := new(string)
	if row.SavedLogo != nil && *row.SavedLogo != "" {
		url := utils.PlayerImage(playerBaseUrl, *row.SavedLogo)
		logo = &url
	}

	banner := new(string)
	if row.SavedFanart != nil && *row.SavedFanart != "" {
		url := utils.PlayerImage(playerBaseUrl, *row.SavedFanart)
		banner = &url
	}

	return Artist{
		Source: Source{
			Id:   row.Srcid,
			Type: Files,
		},
		Id:           row.ID,
		MbzId:        row.Mbzid,
		Name:         row.Name,
		PrimaryUrl:   row.PrimaryUrl,
		SavedPrimary: primary,
		LogoUrl:      row.LogoUrl,
		SavedLogo:    logo,
		FanartUrl:    row.FanartUrl,
		SavedFanart:  banner,
	}
}

// JELLYFIN
func JellyfinDataToAlbum(serverUrl, token string, data jellyfin.BaseItemDto) Album {
	year := data.GetPremiereDate().Format("2006-01-02")

	artists := make([]Artist, 0, len(data.AlbumArtists))
	for _, a := range data.AlbumArtists {
		banner := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Backdrop", "", 0, 1000)
		logo := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Logo", "", 0, 500)

		artists = append(artists, Artist{Id: a.GetId(), Name: a.GetName(),
			PrimaryUrl: utils.JellyfinImageUrl(serverUrl, a.GetId(), "Primary", "", 0, 500),
			FanartUrl:  &banner,
			LogoUrl:    &logo,
		})
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzAlbum"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzAlbum"]
	}

	image := ""
	// getter get for parent so doesnt work on album itself since it has no parent
	if tag := data.ImageTags["Primary"]; tag != nil && *tag != "" {
		image = utils.JellyfinImageUrl(serverUrl, data.GetId(), "Primary", *tag, 0, 500)
	}

	uri := utils.ItemUri(serverUrl, data)

	return Album{
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Uri:      &uri,
		},
		Id:          data.GetId(),
		MbzId:       &mbzId,
		Title:       data.GetName(),
		Artists:     artists,
		ReleaseDate: &year,
		PlayCount:   int64(*data.GetUserData().PlayCount),
		Image:       image,
	}
}

func jellyfinTrackToAlbum(serverUrl string, data jellyfin.BaseItemDto) Album {
	year := data.GetPremiereDate().Format("2006-01-02")
	albumId := data.GetAlbumId()

	artists := make([]Artist, 0, len(data.AlbumArtists))
	for _, a := range data.AlbumArtists {
		banner := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Backdrop", "", 0, 1000)
		logo := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Logo", "", 0, 500)

		artists = append(artists, Artist{Id: a.GetId(), Name: a.GetName(),
			PrimaryUrl: utils.JellyfinImageUrl(serverUrl, a.GetId(), "Primary", "", 0, 500),
			FanartUrl:  &banner,
			LogoUrl:    &logo,
		})
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzAlbum"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzAlbum"]
	}

	uri := utils.ItemUri(serverUrl, data)

	return Album{
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.SeriesId.Get(),
			Uri:      &uri,
		},
		Id:          albumId,
		MbzId:       &mbzId,
		Title:       data.GetAlbum(),
		Artists:     artists,
		ReleaseDate: &year,
		PlayCount:   int64(*data.GetUserData().PlayCount),
		Image:       utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), "Primary", data.GetAlbumPrimaryImageTag(), 0, 500),
	}
}

func JellyfinDataToTrack(serverUrl, userId, deviceId, token string, data jellyfin.BaseItemDto) Track {
	artists := make([]Artist, 0, len(data.AlbumArtists))
	for _, a := range data.AlbumArtists {
		banner := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Backdrop", "", 0, 1000)
		logo := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Logo", "", 0, 500)

		artists = append(artists, Artist{Id: a.GetId(), Name: a.GetName(),
			PrimaryUrl: utils.JellyfinImageUrl(serverUrl, a.GetId(), "Primary", "", 0, 500),
			FanartUrl:  &banner,
			LogoUrl:    &logo,
		})
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzTrack"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzTrack"]
	}

	var specs *TrackSpec
	if len(data.MediaSources) > 0 {
		src := data.MediaSources[0]

		specs = &TrackSpec{
			BitRate: int64(src.GetBitrate()),
			Format:  src.GetContainer(),
		}

		for _, s := range src.MediaStreams {
			if s.GetType() != api.MEDIASTREAMTYPE_AUDIO {
				continue
			}

			specs.Format = s.GetCodec()
			specs.SampleRate = int64(s.GetSampleRate())
			specs.Channels = int64(s.GetChannels())

			if bitrate := s.GetBitRate(); bitrate > 0 {
				specs.BitRate = int64(bitrate)
			}

			break
		}
	}

	uri := utils.ItemUri(serverUrl, data)

	return Track{
		Id:         data.GetId(),
		MbzId:      &mbzId,
		Title:      data.GetName(),
		AlbumId:    data.GetAlbumId(),
		AlbumTitle: data.GetAlbum(),
		DiscNo:     int64(data.GetParentIndexNumber()),
		TrackNo:    int64(data.GetIndexNumber()),
		Duration:   data.GetRunTimeTicks() / 10_000,
		Artists:    artists,
		PlayCount:  int64(*data.GetUserData().PlayCount),
		Specs:      specs,
		Image:      utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), "Primary", data.GetAlbumPrimaryImageTag(), 0, 500),
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      utils.ItemUrl(serverUrl, token, data),
			Uri:      &uri,
		},
	}
}

func JellyfinDataToArtist(serverUrl, userId, deviceId, token string, data jellyfin.BaseItemDto) Artist {

	mbzId := ""
	if data.ProviderIds["MusicBrainzTrack"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzTrack"]
	}

	uri := utils.ItemUri(serverUrl, data)

	primary := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Primary", "", 0, 500)
	banner := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Backdrop", "", 0, 1000)
	logo := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Logo", "", 0, 500)

	return Artist{
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      utils.ItemUrl(serverUrl, token, data),
			Uri:      &uri,
		},
		Id:         data.GetId(),
		MbzId:      &mbzId,
		Name:       data.GetName(),
		PrimaryUrl: primary,
		LogoUrl:    &logo,
		FanartUrl:  &banner,
	}
}

func JellyfinDataToAlbumWithTracks(serverUrl, userId, deviceId, token string, data []jellyfin.BaseItemDto) Album {
	if len(data) == 0 {
		return Album{}
	}

	tracks := make([]Track, 0, len(data))

	for _, t := range data {
		tracks = append(tracks, JellyfinDataToTrack(serverUrl, userId, deviceId, token, t))
	}

	album := jellyfinTrackToAlbum(serverUrl, data[0])

	album.Tracks = tracks
	return album
}

func jellyfinItemToSearchItem(baseUrl, token string, data jellyfin.BaseItemDto) SearchItem {

	var itemType SearchItemType
	switch data.GetType() {
	case jellyfin.BASEITEMKIND_MUSIC_ALBUM:
		itemType = AlbumItem
	case jellyfin.BASEITEMKIND_AUDIO:
		itemType = TrackItem
	case jellyfin.BASEITEMKIND_MUSIC_ARTIST:
		itemType = ArtistItem
	}

	url := ""
	if data.GetType() == jellyfin.BASEITEMKIND_AUDIO {
		url = utils.ItemUrl(baseUrl, token, data)
	}

	var artists *string
	if len(data.GetArtists()) > 0 {
		joined := strings.Join(data.GetArtists(), ", ")
		artists = &joined
	}

	var albumId *string
	if id := data.GetAlbumId(); id != "" {
		albumId = &id
	}

	uri := utils.ItemUri(baseUrl, data)

	id, tag := data.GetId(), ""
	if p, ok := data.GetImageTags()["Primary"]; ok && p != nil {
		tag = *p
	}
	if tag == "" {
		id, tag = data.GetAlbumId(), data.GetAlbumPrimaryImageTag()
	}

	return SearchItem{
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      url,
			Uri:      &uri,
		},
		Id:          data.GetId(),
		Type:        itemType,
		Title:       data.GetName(),
		ImageUrl:    utils.JellyfinImageUrl(baseUrl, id, "Primary", tag, 0, 120),
		ArtistNames: artists,
		AlbumID:     albumId,
	}
}

func JellyfinToSearchItems(data []JellyfinItems) []SearchItem {
	if len(data) == 0 {
		return nil
	}

	items := make([]SearchItem, 0)

	for _, d := range data {
		for _, i := range d.Items {
			items = append(items, jellyfinItemToSearchItem(d.BaseUrl, d.Token, i))
		}
	}

	return items
}
