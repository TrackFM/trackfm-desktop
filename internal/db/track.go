package db

import (
	"context"
	"database/sql"
	"fmt"
	"trackfm/db/generated"
	"trackfm/internal/utils"
)

func UpsertTracks(db *generated.Queries, ctx context.Context, albumId int64, data []*utils.AlbumTrack) error {
	for _, t := range data {
		artists, _ := upsertArtists(db, ctx, t.Artists)

		id, err := db.UpsertTrack(ctx, generated.UpsertTrackParams{
			Mbzid:      sql.NullString{String: t.Id, Valid: true},
			Path:       t.Path,
			AlbumID:    sql.NullInt64{Int64: albumId, Valid: true},
			Title:      t.Title,
			DiscNo:     sql.NullInt64{Int64: int64(t.Disc), Valid: true},
			TrackNo:    sql.NullInt64{Int64: int64(t.Number), Valid: true},
			DurationMs: sql.NullInt64{Int64: int64(t.Duration), Valid: true},
		})

		if err != nil {
			fmt.Println(err)
			return err
		}

		for _, a := range artists {
			err := db.AddTrackArtist(ctx, generated.AddTrackArtistParams{
				TrackID:  sql.NullInt64{Int64: id, Valid: true},
				ArtistID: sql.NullInt64{Int64: a, Valid: true},
			})
			if err != nil {
				fmt.Println(err)
				return err
			}
		}

	}

	return nil
}
