package player

import (
	"encoding/json"
	"fmt"
	"strings"

	"trackfm/db/generated"
	"trackfm/internal/utils"
)

func parseArtist(playerBaseUrl string, raw artistDB) Artist {
	return Artist{
		Source: []Source{
			{
				Id:   raw.SrcId,
				Type: Files,
			},
		},
		Id:           raw.Id,
		MbzId:        raw.MbzId,
		Name:         raw.Name,
		PrimaryUrl:   raw.PrimaryUrl,
		SavedPrimary: utils.ImgFromCache(playerBaseUrl, raw.SavedPrimary),
		LogoUrl:      raw.LogoUrl,
		SavedLogo:    utils.ImgFromCache(playerBaseUrl, raw.SavedLogo),
		FanartUrl:    raw.FanartUrl,
		SavedFanart:  utils.ImgFromCache(playerBaseUrl, raw.SavedFanart),
	}
}

func parseArtists(playerBaseUrl string, raw []artistDB) []Artist {
	artists := make([]Artist, 0, len(raw))
	for _, a := range raw {
		artists = append(artists, parseArtist(playerBaseUrl, a))
	}

	return artists
}

func parseArtistsJSON(playerBaseUrl, raw string) []Artist {
	if raw == "" {
		return nil
	}

	var artists []artistDB

	if err := json.Unmarshal([]byte(raw), &artists); err != nil {
		return nil
	}

	return parseArtists(playerBaseUrl, artists)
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
		Source: []Source{
			{
				Id:   row.Srcid,
				Type: Files,
				Uri:  &row.Path,
			},
		},

		Id:                row.ID,
		MbzId:             row.Mbzid,
		MbzReleaseGroupId: row.MbzReleaseGroupID,
		Title:             row.Title,
		Artists:           parseArtistsJSON(playerBaseUrl, row.Artists),
		ReleaseDate:       row.ReleasedDate,
		AddedAt:           row.AddedAt,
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

func TrackFromRow(playerBaseUrl string, rows []generated.TrackWithDetail) []Track {
	allTracks := make([]Track, 0, len(rows))

	for _, r := range rows {
		thumbnail := new(string)
		if r.AlbumSavedThumbnail != nil && *r.AlbumSavedThumbnail != "" {
			url := utils.PlayerImage(playerBaseUrl, *r.AlbumSavedThumbnail)
			thumbnail = &url
		}

		// TODO: get url for jellyfin source

		allTracks = append(allTracks, Track{
			Source: Source{
				Id:   r.Srcid,
				Type: Files,
				Url:  fmt.Sprintf("%s/audio/%s", playerBaseUrl, r.ID),
				Uri:  &r.Path,
			},
			Id:                   r.ID,
			MbzId:                r.Mbzid,
			Title:                r.Title,
			AlbumId:              r.AlbumID,
			AlbumTitle:           r.AlbumTitle,
			AlbumMbzReleaseGroup: *r.AlbumMbzReleaseGroup,
			Duration:             r.DurationMs,
			Artists:              parseArtistsJSON(playerBaseUrl, r.Artists),
			DiscNo:               r.DiscNo,
			TrackNo:              r.TrackNo,

			PlayCount:  r.PlayCount,
			Image:      r.AlbumThumbnailUrl,
			SavedImage: thumbnail,

			Specs: &TrackSpec{
				BitRate:    r.Bitrate,
				SampleRate: r.SampleRate,
				Channels:   r.Channels,
				Format:     r.Format,
			},
		})
	}

	return allTracks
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
		Source: []Source{
			{
				Id:   row.Srcid,
				Type: Files,
			},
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
