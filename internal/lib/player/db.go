package player

import (
	"encoding/json"
	"fmt"
	"strings"

	"trackfm/db/generated"
	"trackfm/internal/utils"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

type JellyfinServer struct {
	Url   string
	Token string
}

type SourceResolver struct {
	PlayerUrl string
	Jellyfin  map[string]JellyfinServer
}

func (r SourceResolver) Source(srcId, path, trackId string) Source {
	srv, isJellyfin := r.Jellyfin[srcId]

	if !isJellyfin {
		s := Source{Id: srcId, Type: Files}
		if path != "" {
			s.Uri = &path
		}
		if trackId != "" {
			s.Url = fmt.Sprintf("%s/audio/%s", r.PlayerUrl, trackId)
		}
		return s
	}

	s := Source{Id: srcId, Type: Jellyfin, ServerId: &srcId}
	if path == "" {
		return s
	}

	item := jellyfin.NewBaseItemDto()
	item.SetServerId(srcId)
	item.SetId(path[strings.LastIndex(path, "/")+1:])

	uri := utils.ItemUri(srv.Url, *item)
	s.Uri = &uri
	if trackId != "" {
		s.Url = utils.ItemUrl(srv.Url, srv.Token, *item)
	}
	return s
}

func parseArtist(r SourceResolver, raw artistDB) Artist {
	return Artist{
		Source: []Source{
			r.Source(raw.SrcId, "", ""),
		},
		Id:           raw.Id,
		MbzId:        raw.MbzId,
		Name:         raw.Name,
		PrimaryUrl:   raw.PrimaryUrl,
		SavedPrimary: utils.ImgFromCache(r.PlayerUrl, raw.SavedPrimary),
		LogoUrl:      raw.LogoUrl,
		SavedLogo:    utils.ImgFromCache(r.PlayerUrl, raw.SavedLogo),
		FanartUrl:    raw.FanartUrl,
		SavedFanart:  utils.ImgFromCache(r.PlayerUrl, raw.SavedFanart),
	}
}

func parseArtists(r SourceResolver, raw []artistDB) []Artist {
	artists := make([]Artist, 0, len(raw))
	for _, a := range raw {
		artists = append(artists, parseArtist(r, a))
	}

	return artists
}

func parseArtistsJSON(r SourceResolver, raw string) []Artist {
	if raw == "" {
		return nil
	}

	var artists []artistDB

	if err := json.Unmarshal([]byte(raw), &artists); err != nil {
		return nil
	}

	return parseArtists(r, artists)
}

func AlbumFromRow(r SourceResolver, thumbnail bool, row generated.AlbumWithArtist) Album {
	img := row.SavedCover
	if thumbnail {
		img = row.SavedThumbnail
	}

	return Album{
		Source: []Source{
			r.Source(row.Srcid, row.Path, ""),
		},

		Id:                row.ID,
		MbzId:             row.Mbzid,
		MbzReleaseGroupId: row.MbzReleaseGroupID,
		Title:             row.Title,
		Artists:           parseArtistsJSON(r, row.Artists),
		ReleaseDate:       row.ReleasedDate,
		AddedAt:           row.AddedAt,
		PlayCount:         row.PlayCount,
		Image:             *row.ThumbnailUrl,
		SavedImage:        utils.ImgFromCache(r.PlayerUrl, img),
	}
}

func AlbumsFromRows(r SourceResolver, rows []generated.AlbumWithArtist) []Album {
	albums := make([]Album, 0, len(rows))

	for _, row := range rows {
		albums = append(albums, AlbumFromRow(r, true, row))
	}

	return albums
}

func ItemToSearchItem(r SourceResolver, row generated.SearchRow) SearchItem {
	image := row.ImageURL
	if image != "" && !strings.Contains(image, "/") {
		image = utils.PlayerImage(r.PlayerUrl, image)
	}

	var itemType SearchItemType
	trackId := ""
	switch row.ItemType {
	case "album":
		itemType = AlbumItem
	case "track":
		itemType = TrackItem
		trackId = row.ItemID
	case "artist":
		itemType = ArtistItem
	}

	return SearchItem{
		Source: []Source{
			r.Source(row.SrcID, "", trackId),
		},
		Type:        itemType,
		Id:          row.ItemID,
		Title:       row.Title,
		ImageUrl:    image,
		ArtistNames: &row.ArtistNames,
		AlbumID:     row.AlbumID,

		MbzId:           row.MbzID,
		MbzReleaseGroup: row.ReleaseGroupID,
	}
}

func TrackFromRow(r SourceResolver, rows []generated.TrackWithDetail) []Track {
	allTracks := make([]Track, 0, len(rows))

	for _, row := range rows {
		allTracks = append(allTracks, Track{
			Source:               r.Source(row.Srcid, row.Path, row.ID),
			Id:                   row.ID,
			MbzId:                row.Mbzid,
			Title:                row.Title,
			AlbumId:              row.AlbumID,
			AlbumTitle:           row.AlbumTitle,
			AlbumMbzReleaseGroup: *row.AlbumMbzReleaseGroup,
			Duration:             row.DurationMs,
			Artists:              parseArtistsJSON(r, row.Artists),
			DiscNo:               row.DiscNo,
			TrackNo:              row.TrackNo,

			PlayCount:  row.PlayCount,
			Image:      *row.AlbumThumbnailUrl,
			SavedImage: utils.ImgFromCache(r.PlayerUrl, row.AlbumSavedThumbnail),

			Specs: &TrackSpec{
				BitRate:    row.Bitrate,
				SampleRate: row.SampleRate,
				Channels:   row.Channels,
				Format:     row.Format,
			},
		})
	}

	return allTracks
}

func ArtistFromRow(r SourceResolver, row generated.Artist) Artist {
	return Artist{
		Source: []Source{
			r.Source(row.Srcid, "", ""),
		},
		Id:           row.ID,
		MbzId:        row.Mbzid,
		Name:         row.Name,
		PrimaryUrl:   utils.Deref(row.PrimaryUrl),
		SavedPrimary: utils.ImgFromCache(r.PlayerUrl, row.SavedPrimary),
		LogoUrl:      row.LogoUrl,
		SavedLogo:    utils.ImgFromCache(r.PlayerUrl, row.SavedLogo),
		FanartUrl:    row.FanartUrl,
		SavedFanart:  utils.ImgFromCache(r.PlayerUrl, row.SavedFanart),
	}
}
