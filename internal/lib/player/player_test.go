package player

import (
	"context"
	"database/sql"
	"os"
	"reflect"
	"testing"
	"trackfm/db/generated"

	_ "modernc.org/sqlite"
)

func TestArtistArtworkFromDatabase(t *testing.T) {
	schema, err := os.ReadFile("../../../db/schema.sql")
	if err != nil {
		t.Fatal(err)
	}
	for _, cache := range []string{"populated", "null", "empty"} {
		t.Run(cache, func(t *testing.T) {
			db, err := sql.Open("sqlite", ":memory:")
			if err != nil {
				t.Fatal(err)
			}
			t.Cleanup(func() { db.Close() })
			db.SetMaxOpenConns(1)
			if _, err := db.Exec(string(schema)); err != nil {
				t.Fatal(err)
			}

			var primary, logo, fanart any
			switch cache {
			case "populated":
				primary, logo, fanart = "primary-mbid", "logo-mbid", "fanart-mbid"
			case "empty":
				primary, logo, fanart = "", "", ""
			}
			if _, err := db.Exec(`INSERT INTO artists (
				id, srcId, mbzid, name, primary_url, saved_primary, logo_url, saved_logo, fanart_url, saved_fanart
			) VALUES ('artist', 'source', 'mbid', 'Artist', 'https://images/thumb.jpg', ?, 'https://images/logo.png', ?, 'https://images/fanart.jpg', ?)`, primary, logo, fanart); err != nil {
				t.Fatal(err)
			}
			if _, err := db.Exec(`
				INSERT INTO artists (id, srcId, name) VALUES ('unknown', 'source', 'Unknown');
				INSERT INTO albums (id, srcId, path, title, released_date) VALUES ('album', 'source', '/album', 'Album', '2026-01-01');
				INSERT INTO tracks (id, srcId, path, title, album_id, play_count) VALUES ('track', 'source', '/album/track', 'Track', 'album', 1);
				INSERT INTO album_artists VALUES ('album', 'artist'), ('album', 'unknown');
				INSERT INTO track_artists VALUES ('track', 'artist'), ('track', 'unknown');
			`); err != nil {
				t.Fatal(err)
			}

			want := Artist{
				Id: "artist", SrcId: "source", MbzId: new("mbid"), Name: "Artist",
				PrimaryUrl: "https://images/thumb.jpg",
				LogoUrl:    new("https://images/logo.png"),
				FanartUrl:  new("https://images/fanart.jpg"),
			}
			if cache == "populated" {
				want.SavedPrimary = new("http://player/image/primary-mbid")
				want.SavedLogo = new("http://player/image/logo-mbid")
				want.SavedFanart = new("http://player/image/fanart-mbid")
			}
			checkArtists := func(t *testing.T, artists []Artist) {
				t.Helper()
				if len(artists) != 2 {
					t.Fatalf("got %d artists, want 2", len(artists))
				}
				for _, artist := range artists {
					expected := want
					if artist.Id == "unknown" {
						expected = Artist{Id: "unknown", SrcId: "source", Name: "Unknown", PrimaryUrl: "/album/default.png"}
					}
					if !reflect.DeepEqual(artist, expected) {
						t.Errorf("artist fields were lost or incorrectly mapped: got %+v, want %+v", artist, expected)
					}
				}
			}

			queries, ctx := generated.New(db), context.Background()
			albums, err := queries.GetAlbums(ctx)
			if err != nil || len(albums) != 1 {
				t.Fatalf("GetAlbums(): %v, %v", albums, err)
			}
			checkArtists(t, AlbumFromRow("http://player", true, albums[0]).Artists)

			row, err := queries.GetAlbumById(ctx, "album")
			if err != nil {
				t.Fatal(err)
			}
			album := AlbumWithTracksFromRow("http://player", row)
			checkArtists(t, album.Artists)
			if len(album.Tracks) != 1 {
				t.Fatalf("got %d album tracks, want 1", len(album.Tracks))
			}
			checkArtists(t, album.Tracks[0].Artists)

			tracks, err := queries.GetMostPlayedTracks(ctx)
			if err != nil || len(tracks) != 1 {
				t.Fatalf("GetMostPlayedTracks(): %v, %v", tracks, err)
			}
			checkArtists(t, TrackFromRow("http://player", tracks[0]).Artists)
		})
	}
}
