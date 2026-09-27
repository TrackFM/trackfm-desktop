package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/musicbrainz"
)

func UpsertAlbum(db *generated.Queries, ctx context.Context, data *musicbrainz.AlbumData) (int64, error) {
	artists, err := upsertArtists(db, ctx, data.Artists)
	if err != nil {
		return 0, err
	}

	id, err := db.UpsertAlbum(ctx, generated.UpsertAlbumParams{
		Mbzid:          &data.Id,
		Path:           data.Path,
		Title:          data.Name,
		ThumbnailUrl:   data.Images.ThumbnailUrl,
		CoverUrl:       data.Images.CoverUrl,
		SavedThumbnail: &data.Images.SavedThumbnailUrl,
		SavedCover:     &data.Images.SavedCoverUrl,
		ReleasedDate:   &data.Date,
	})

	if err != nil {
		return 0, err
	}

	for _, a := range artists {
		if err := db.AddAlbumArtist(ctx, generated.AddAlbumArtistParams{
			AlbumID:  &id,
			ArtistID: &a,
		}); err != nil {
			return 0, err
		}
	}

	return id, nil
}

func GetNewReleases(db *generated.Queries, ctx context.Context) ([]generated.AlbumWithArtist, error) {
	return db.GetNewReleases(ctx)
}

func GetMostPlayedAlbums(db *generated.Queries, ctx context.Context) ([]generated.AlbumWithArtist, error) {
	return db.GetMostPlayedAlbums(ctx)
}
