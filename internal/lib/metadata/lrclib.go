package metadata

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"trackfm/internal/utils"
)

var toRemove = []string{"...", "♪"}

var LrclibUrl = &url.URL{
	Scheme: "https",
	Host:   "lrclib.net",
	Path:   "/api",
}

func getLyrics(albumName string, track AlbumTrack) (*TrackLyrics, error) {
	if len(track.Artists) == 0 {
		return nil, fmt.Errorf("track has no artists")
	}

	pathElt := []string{"get"}
	queries := map[string]string{
		"track_name":  track.Title,
		"album_name":  albumName,
		"artist_name": track.Artists[0].Name,
		"duration":    strconv.Itoa(track.Duration / 1000),
	}

	url := utils.BuildUrl(LrclibUrl, pathElt, queries)

	req, err := http.NewRequest(http.MethodGet, url.String(), nil)
	if err != nil {
		return nil, err
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("failed to get lyrics: %d", resp.StatusCode)
	}

	lyrics := new(lrclibLyricsResponse)
	if err := json.NewDecoder(resp.Body).Decode(&lyrics); err != nil {
		return nil, err
	}

	return &TrackLyrics{
		Plain:      &lyrics.PlainLyrics,
		Synced:     &lyrics.SyncedLyrics,
		WordSynced: &lyrics.WordSyncedLyrics,
	}, nil
}

func ParsePlain(plain string) []string {
	lines := strings.Split(plain, "\n")

	for i, l := range lines {
		line := strings.TrimSpace(l)

		if slices.Contains(toRemove, line) {
			lines[i] = ""
		}
	}

	return lines
}

func ParseSynced(synced string) []SyncedLyric {
	const tsLen = len("[00:00.00]")

	var lyrics []SyncedLyric
	for line := range strings.SplitSeq(synced, "\n") {
		line = strings.TrimSpace(line)
		if len(line) < tsLen {
			continue
		}

		var min, sec, centi int
		if _, err := fmt.Sscanf(line[:tsLen], "[%d:%d.%d]", &min, &sec, &centi); err != nil {
			continue
		}

		lyric := strings.TrimSpace(line[tsLen:])
		if slices.Contains(toRemove, lyric) {
			lyric = ""
		}

		lyrics = append(lyrics, SyncedLyric{
			Timestamp: int64(min*60_000 + sec*1_000 + centi*10),
			Lyric:     lyric,
		})
	}
	return lyrics
}

// TODO
func ParseWordSynced(wordSynced string) []WordSyncedLyric {

	return []WordSyncedLyric{}
}
