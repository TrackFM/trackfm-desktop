package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"
)

func UpsertAlbum(db *generated.Queries, ctx context.Context, data *library.AlbumData) (string, error) {
	artists, err := upsertArtists(db, ctx, data.Artists)
	if err != nil {
		return "", err
	}

	pk := utils.UuidV7()
	if data.Id != "" {
		pk = data.Id
	}

	id, err := db.UpsertAlbum(ctx, generated.UpsertAlbumParams{
		ID:                pk,
		Srcid:             data.SrcId,
		Mbzid:             utils.NilPtr(data.Mbzid),
		MbzReleaseGroupID: utils.NilPtr(data.ReleaseGroupId),
		Path:              data.Path,
		Title:             data.Name,
		ThumbnailUrl:      utils.NilPtr(data.Images.ThumbnailUrl),
		CoverUrl:          utils.NilPtr(data.Images.CoverUrl),
		SavedThumbnail:    utils.NilPtr(data.Images.SavedThumbnailUrl),
		SavedCover:        utils.NilPtr(data.Images.SavedCoverUrl),
		ReleasedDate:      utils.NilPtr(data.Date),
	})

	if err != nil {
		return "", err
	}

	for _, a := range artists {
		if err := db.AddAlbumArtist(ctx, generated.AddAlbumArtistParams{
			AlbumID:  &id,
			ArtistID: &a,
		}); err != nil {
			return "", err
		}
	}

	return id, nil
}
