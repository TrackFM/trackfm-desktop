package player

import (
	"encoding/json"
	"fmt"
	"strings"

	"trackfm/db/generated"
	"trackfm/internal/lib/metadata"
	"trackfm/internal/utils"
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
			Source: Source{
				Id:   r.SrcId,
				Type: Files,
				Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, r.Id),
				Uri:  &r.Path,
			},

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

			Lyrics: &TrackLyrics{
				Plain:      metadata.ParsePlain(r.Lyrics),
				Synced:     metadata.ParseSynced(r.SyncedLyrics),
				WordSynced: metadata.ParseWordSynced(r.WordSyncedLyrics),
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

		Id:                row.ID,
		MbzId:             row.Mbzid,
		MbzReleaseGroupId: row.MbzReleaseGroupID,
		Title:             row.Title,
		Artists:           parseArtistsJSON(playerBaseUrl, row.Artists),
		ReleaseDate:       row.ReleasedDate,
		PlayCount:         row.PlayCount,
		Image:             row.CoverUrl,
		SavedImage:        &cover,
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

		Id:                row.ID,
		MbzId:             row.Mbzid,
		MbzReleaseGroupId: row.MbzReleaseGroupID,
		Title:             row.Title,
		Artists:           parseArtistsJSON(playerBaseUrl, row.Artists),
		Tracks:            parseTracksJSON(playerBaseUrl, row.Tracks),
		ReleaseDate:       row.ReleasedDate,
		PlayCount:         row.PlayCount,
		Image:             row.CoverUrl,
		SavedImage:        &cover,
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
		Source: Source{
			Id:   row.Srcid,
			Type: Files,
			Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, row.ID),
			Uri:  &row.Path,
		},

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

		Lyrics: &TrackLyrics{
			Plain:      metadata.ParsePlain(*row.Lyrics),
			Synced:     metadata.ParseSynced(*row.SyncedLyrics),
			WordSynced: metadata.ParseWordSynced(*row.WordsyncedLyrics),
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
