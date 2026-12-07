package metadata

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"time"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"
)

var client = &http.Client{
	Timeout: 60 * time.Second,
	Transport: &http.Transport{
		ResponseHeaderTimeout: 45 * time.Second,
		IdleConnTimeout:       90 * time.Second,
	},
}

var MBZurl = &url.URL{
	Scheme: "https",
	Host:   "musicbrainz.org",
	Path:   "/ws/2",
}

var fetchTicker = time.Tick(3500 * time.Millisecond)

// rate limiter got 1/req sec but multiple go routines call it
func getDataFromMbz[T any](method string, url *url.URL, retry int) (*T, error) {
	var status int
	var response *http.Response
	var err error

	for attempt := 1; attempt != retry; attempt++ {
		<-fetchTicker

		req, reqErr := utils.BuildRequest(method, url, nil)
		if reqErr != nil {
			return nil, reqErr
		}

		response, err = client.Do(req)
		if err != nil {
			fmt.Printf("Request Error:  %d/%d: %v\n", attempt, retry, err)
			continue
		}

		status = response.StatusCode
		if status == http.StatusOK || status == http.StatusNotFound {
			break
		}

		response.Body.Close()
		response = nil
		fmt.Printf("retrying, attempt %d/%d (status %d)\n", attempt, retry, status)
	}

	if response == nil {
		if err != nil {
			return nil, fmt.Errorf("request failed after %d retries: %w", retry, err)
		}
		return nil, fmt.Errorf("request failed after %d retries: last status %d", retry, status)
	}

	defer response.Body.Close()
	body := new(T)
	if err := json.NewDecoder(response.Body).Decode(body); err != nil {
		return nil, err
	}

	return body, nil
}

func ParseTags(tags map[string]any) (*MusicBrainzTags, error) {
	data := new(MusicBrainzTags)

	desiredTags := []MBZTags{trackId, releaseGroupId, albumId, artistId}

	for k, v := range tags {
		if slices.Contains(desiredTags, MBZTags(k)) {
			value, ok := v.(string)
			if !ok {
				return nil, errors.New("tag value is not a string")
			}

			switch k {
			case string(trackId):
				data.TrackId = value
			case string(releaseGroupId):
				data.ReleaseGroupId = value
			case string(albumId):
				data.AlbumId = value
			case string(artistId):
				data.ArtistId = value
			}
		}
	}

	return data, nil
}

func GetAlbumData(albumId string) (*library.AlbumData, error) {
	pathElt := []string{"release", albumId}
	queries := map[string]string{
		"fmt": "json",
		"inc": "artist-credits+recordings+release-groups",
	}

	url := utils.BuildUrl(MBZurl, pathElt, queries)

	data, err := getDataFromMbz[MBZReleaseResponse](http.MethodGet, url, -1)
	if err != nil {
		return nil, err
	}

	//TODO: check if any cover art else take from releasegroupid here in this fn or separate
	albumData := new(library.AlbumData)

	albumData.Id = data.Id
	albumData.ReleaseGroupId = data.ReleaseGroup.Id
	albumData.Date = data.Date
	albumData.Name = data.Title

	for _, m := range data.Media {
		albumData.TracksCount += m.TrackCount

		for i, t := range m.Tracks {
			trackNumber, err := strconv.Atoi(t.Number)
			if err != nil {
				trackNumber = i + 1
			}

			track := library.AlbumTrack{
				Id: t.Recording.Id, Disc: m.Position, Number: trackNumber, Title: t.Recording.Title, Duration: t.Length,
			}

			for _, a := range t.Recording.ArtistCredit {
				track.Artists = append(track.Artists, &library.Artist{Id: a.Artist.Id, Name: a.Artist.Name})
			}

			albumData.Tracks = append(albumData.Tracks, &track)
		}
	}

	for _, a := range data.ArtistCredit {
		albumData.Artists = append(albumData.Artists, &library.Artist{Id: a.Artist.Id, Name: a.Name})
	}

	return albumData, nil
}

func GetAlbumIds(album, artist string, trackCount int) (string, string, error) {
	pathElt := []string{"release"}
	queries := map[string]string{
		"fmt": "json",
		"query": fmt.Sprintf(
			`release:"%s" AND artist:"%s" AND tracks:%d`,
			utils.NormalizeAlbumName(album),
			artist,
			trackCount,
		),
	}

	url := utils.BuildUrl(MBZurl, pathElt, queries)

	data, err := getDataFromMbz[MBZQueryResponse](http.MethodGet, url, -1)
	if err != nil {
		return "", "", err
	}

	if len(data.Releases) > 0 {
		for _, r := range data.Releases {
			if r.TrackCount == trackCount {
				return r.Id, r.ReleaseGroup.Id, nil
			}
		}
		// return the first one if tracks length doesnt match
		fallback := data.Releases[0]
		return fallback.Id, fallback.ReleaseGroup.Id, nil
	}

	return "", "", errors.New("no album matched")
}

func GetArtistData(mbzid string) (*library.Artist, error) {
	pathElt := []string{"artist", mbzid}
	queries := map[string]string{
		"fmt": "json",
		"inc": "genres",
	}

	url := utils.BuildUrl(MBZurl, pathElt, queries)

	data, err := getDataFromMbz[MBZArtistResponse](http.MethodGet, url, -1)
	if err != nil {
		return nil, err
	}

	artist := new(library.Artist)
	artist.Id = mbzid
	artist.Name = data.Name

	artist.Images = GetArtistImages(mbzid)

	return artist, nil
}
