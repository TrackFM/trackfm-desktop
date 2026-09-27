package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/musicbrainz"
)

func UpsertTracks(db *generated.Queries, ctx context.Context, albumId int64, data []*musicbrainz.AlbumTrack) error {
	for _, t := range data {
		artists, err := upsertArtists(db, ctx, t.Artists)
		if err != nil {
			return err
		}

		id, err := db.UpsertTrack(ctx, generated.UpsertTrackParams{
			Mbzid:      &t.Id,
			Path:       t.Path,
			AlbumID:    albumId,
			Title:      t.Title,
			DiscNo:     int64(t.Disc),
			TrackNo:    int64(t.Number),
			DurationMs: int64(t.Duration),
		})

		if err != nil {
			return err
		}

		for _, a := range artists {
			if err := db.AddTrackArtist(ctx, generated.AddTrackArtistParams{
				TrackID:  &id,
				ArtistID: &a,
			}); err != nil {
				return err
			}
		}

	}

	return nil
}

func UpdateTrack(db *generated.Queries, ctx context.Context, id int64) error {
	return db.UpdatePlayCount(ctx, id)
}
