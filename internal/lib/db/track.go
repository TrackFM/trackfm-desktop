package db

import (
	"context"
	"database/sql"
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
			Mbzid:      sql.NullString{String: t.Id, Valid: t.Id != ""},
			Path:       t.Path,
			AlbumID:    sql.NullInt64{Int64: albumId, Valid: true},
			Title:      t.Title,
			DiscNo:     sql.NullInt64{Int64: int64(t.Disc), Valid: true},
			TrackNo:    sql.NullInt64{Int64: int64(t.Number), Valid: true},
			DurationMs: sql.NullInt64{Int64: int64(t.Duration), Valid: true},
		})

		if err != nil {
			return err
		}

		for _, a := range artists {
			if err := db.AddTrackArtist(ctx, generated.AddTrackArtistParams{
				TrackID:  sql.NullInt64{Int64: id, Valid: true},
				ArtistID: sql.NullInt64{Int64: a, Valid: true},
			}); err != nil {
				return err
			}
		}

	}

	return nil
}
