package player

import (
	"encoding/json"
	"fmt"

	"trackfm/db/generated"
	"trackfm/internal/utils"

	"github.com/sj14/jellyfin-go/api"
	jellyfin "github.com/sj14/jellyfin-go/api"
)

func parseArtistsJSON(raw string) []Artist {
	if raw == "" {
		return nil
	}

	var refs []artistDB

	if err := json.Unmarshal([]byte(raw), &refs); err != nil {
		return nil
	}

	artists := make([]Artist, 0, len(refs))

	for _, r := range refs {
		artists = append(artists, Artist{
			Id:   r.Id,
			Name: r.Name,
		})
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
		artists := make([]Artist, 0, len(r.Artists))

		for _, artist := range r.Artists {
			artists = append(artists, Artist{
				Id:   artist.Id,
				Name: artist.Name,
			})
		}

		thumbnail := ""
		if *r.SavedThumbnail != "" {
			thumbnail = fmt.Sprintf("%s/image/%s", playerBaseUrl, *r.SavedThumbnail)
		}

		tracks = append(tracks, Track{
			Id:         r.Id,
			MbzId:      r.MbzId,
			Title:      r.Title,
			AlbumId:    r.AlbumId,
			AlbumTitle: r.AlbumTitle,
			Duration:   r.DurationMs,
			Artists:    artists,
			DiscNo:     r.DiscNo,
			TrackNo:    r.TrackNo,

			Image:      r.ThumbnailUrl,
			SavedImage: &thumbnail,

			Source: Source{
				Type: Files,
				Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, r.Id),
				Uri:  r.Path,
			},
		})
	}

	return tracks
}

func AlbumFromRow(playerBaseUrl string, thumbnail bool, row generated.AlbumWithArtist) Album {
	img := *row.SavedCover
	if thumbnail {
		img = *row.SavedThumbnail
	}

	cover := ""
	if img != "" {
		cover = fmt.Sprintf("%s/image/%s", playerBaseUrl, img)
	}

	return Album{
		Source: Source{
			Type: Files,
			Uri:  row.Path,
		},

		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(row.Artists),
		ReleaseDate: row.ReleasedDate,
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
	if *row.SavedCover != "" {
		cover = fmt.Sprintf("%s/image/%s", playerBaseUrl, *row.SavedCover)
	}

	return Album{
		Source: Source{
			Type: Files,
			Uri:  row.Path,
		},

		Id:          row.ID,
		MbzId:       row.Mbzid,
		Title:       row.Title,
		Artists:     parseArtistsJSON(row.Artists),
		Tracks:      parseTracksJSON(playerBaseUrl, row.Tracks),
		ReleaseDate: row.ReleasedDate,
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

// JELLYFIN
func JellyfinDataToAlbum(serverUrl, token string, data jellyfin.BaseItemDto) Album {
	year := data.GetPremiereDate().Format("2006-01-02")

	artists := make([]Artist, 0, len(data.Artists))
	for _, a := range data.AlbumArtists {
		artists = append(artists, Artist{Id: a.GetId(), Name: a.GetName()})
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzAlbum"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzAlbum"]
	}

	image := ""
	if tag := data.ImageTags["Primary"]; tag != nil && *tag != "" {
		image = utils.JellyfinImageUrl(serverUrl, data.GetId(), *tag, 500)
	}

	return Album{
		Source: Source{
			Type:     Jellyfin,
			ServerId: data.GetServerId(),
			Uri:      fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, data.GetId(), data.GetServerId()),
		},
		Id:          data.GetId(),
		MbzId:       &mbzId,
		Title:       data.GetName(),
		Artists:     artists,
		ReleaseDate: &year,
		Image:       image,
	}
}

func jellyfinTrackToAlbum(serverUrl string, data jellyfin.BaseItemDto) Album {
	year := data.GetPremiereDate().Format("2006-01-02")
	albumId := data.GetAlbumId()

	artists := make([]Artist, 0, len(data.AlbumArtists))
	for _, a := range data.AlbumArtists {
		artists = append(artists, Artist{Id: a.GetId(), Name: a.GetName()})
	}

	image := ""
	if data.GetAlbumPrimaryImageTag() != "" {
		image = utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), data.GetAlbumPrimaryImageTag(), 500)
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzAlbum"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzAlbum"]
	}

	return Album{
		Source: Source{
			Type:     Jellyfin,
			ServerId: data.GetServerId(),
			Uri:      fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, albumId, data.GetServerId()),
		},
		Id:          albumId,
		MbzId:       &mbzId,
		Title:       data.GetAlbum(),
		Artists:     artists,
		ReleaseDate: &year,
		Image:       image,
	}
}

func jellyfinDataToTrack(serverUrl, token string, data jellyfin.BaseItemDto) Track {
	artists := make([]Artist, 0, len(data.Artists))
	for _, a := range data.Artists {
		artists = append(artists, Artist{Name: a})
	}

	mbzId := ""
	if data.ProviderIds["MusicBrainzTrack"] != nil {
		mbzId = *data.ProviderIds["MusicBrainzTrack"]
	}

	fmt.Println(data.ImageTags)

	image := ""
	if data.GetAlbumPrimaryImageTag() != "" {
		image = utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), data.GetAlbumPrimaryImageTag(), 500)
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

			specs.Codec = s.GetCodec()
			specs.BitDepth = int64(s.GetBitDepth())
			specs.SampleRate = int64(s.GetSampleRate())
			specs.Channels = int64(s.GetChannels())

			if bitrate := s.GetBitRate(); bitrate > 0 {
				specs.BitRate = int64(bitrate)
			}

			break
		}
	}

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
		Specs:      specs,
		Image:      image,
		Source: Source{
			Type:     Jellyfin,
			ServerId: data.GetServerId(),
			Url: fmt.Sprintf("%s/Audio/%s/stream?static=true&api_key=%s",
				serverUrl, data.GetId(), token),
			Uri: fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, data.GetId(), data.GetServerId()),
		},
	}
}

func JellyfinDataToAlbumWithTracks(serverUrl, token string, data []jellyfin.BaseItemDto) Album {
	if len(data) == 0 {
		return Album{}
	}

	tracks := make([]Track, 0, len(data))

	for _, t := range data {
		tracks = append(tracks, jellyfinDataToTrack(serverUrl, token, t))
	}

	album := jellyfinTrackToAlbum(serverUrl, data[0])

	album.Tracks = tracks
	return album
}
