package utils

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"slices"
	"time"
)

var client = &http.Client{
	Transport: &http.Transport{},
}

var MBZurl = &url.URL{
	Scheme: "https",
	Host:   "musicbrainz.org",
	Path:   "/ws/2",
}

func buildUrl(pathElt []string, queries map[string]string) *url.URL {
	url := MBZurl.JoinPath(pathElt...)
	query := url.Query()

	for k, v := range queries {
		query.Add(k, v)
	}

	url.RawQuery = query.Encode()

	return url
}

func buildRequest(method string, url *url.URL, body io.Reader) (*http.Request, error) {
	req, err := http.NewRequest(method, url.String(), body)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "TrackFM/0.0.1 ( https://trackfm.app/contact )")
	req.Header.Set("Accept", "application/json")
	return req, nil
}

var fetchTicker = time.Tick(time.Second)

// rate limiter got 1/req sec but multiple go routines call it
func getDataFromMbz[T any](method string, url *url.URL, retry int) (*T, error) {
	req, err := buildRequest(method, url, nil)
	if err != nil {
		return nil, err
	}

	var status int
	var response *http.Response

	attempt := 0

	for attempt <= retry {
		<-fetchTicker
		response, err = client.Do(req)
		if err != nil {
			attempt++
			continue
		}

		status = response.StatusCode
		if status == http.StatusOK {
			break
		}

		response.Body.Close()
		attempt++
		fmt.Printf("retrying, attempt %d/%d\n", attempt, retry)
	}

	if attempt > retry {
		return nil, fmt.Errorf("exceed max retry (%d)", retry)
	}

	defer response.Body.Close()
	body := new(T)
	if err := json.NewDecoder(response.Body).Decode(body); err != nil {
		return nil, err
	}

	return body, nil
}

type MBZTags string

const (
	trackId        MBZTags = "musicbrainz_trackid"
	releaseGroupId MBZTags = "musicbrainz_releasegroupid"
	albumId        MBZTags = "musicbrainz_albumid"
	artistId       MBZTags = "musicbrainz_artistid"
)

type MusicBrainzTags struct {
	TrackId        string
	ReleaseGroupId string
	AlbumId        string
	ArtistId       string
}

func ParseMBZTags(tags map[string]any) (*MusicBrainzTags, error) {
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

// TODO: separate like realease media etc in its own struct
type MBZReleaseResponse struct {
	Id        string `json:"id"`
	Title     string `json:"title"`
	Date      string `json:"date"`
	CoversArt struct {
		Count int `json:"count"`
	} `json:"cover-art-archive"`
	ArtistCredit []struct {
		Name   string `json:"name"`
		Artist struct {
			Id string `json:"id"`
		} `json:"artist"`
	} `json:"artist-credit"`
	Media []struct {
		TrackCount int `json:"track-count"`
		Tracks     []struct {
			Number    int `json:"position"`
			Recording struct {
				Id           string `json:"id"`
				Title        string `json:"title"`
				ArtistCredit []struct {
					Artist struct {
						Id   string `json:"id"`
						Name string `json:"name"`
					} `json:"artist"`
				} `json:"artist-credit"`
			} `json:"recording"`
			Length int `json:"length"`
		} `json:"tracks"`
		Position int `json:"position"`
	} `json:"media"`
}

type AlbumData struct {
	Id          string
	Path        string
	Date        string
	Name        string
	Image       string
	Artists     []*Artist
	TracksCount int
	Tracks      []*AlbumTrack
	// add genre maybe later if usefull
}

type Artist struct {
	Id   string
	Name string
}

type AlbumTrack struct {
	Id       string
	Disc     int
	Number   int
	Title    string
	Duration int
	Path     string
	Artists  []*Artist
}

func GetAlbumData(albumId, releaseGroupId string) (*AlbumData, error) {
	pathElt := []string{"release", albumId}
	queries := map[string]string{
		"fmt": "json",
		"inc": "artist-credits+recordings",
	}

	url := buildUrl(pathElt, queries)

	data, err := getDataFromMbz[MBZReleaseResponse]("GET", url, 8)
	if err != nil {
		return nil, err
	}

	// chek if any cover art else take from releasegroupid
	albumData := new(AlbumData)

	albumData.Id = data.Id
	albumData.Date = data.Date
	albumData.Name = data.Title
	albumData.Image = ""

	for _, m := range data.Media {
		albumData.TracksCount += m.TrackCount

		for _, t := range m.Tracks {
			track := AlbumTrack{
				Id: t.Recording.Id, Disc: m.Position, Number: t.Number, Title: t.Recording.Title, Duration: t.Length,
			}

			for _, a := range t.Recording.ArtistCredit {
				track.Artists = append(track.Artists, &Artist{Id: a.Artist.Id, Name: a.Artist.Name})
			}

			albumData.Tracks = append(albumData.Tracks, &track)
		}
	}

	for _, a := range data.ArtistCredit {
		albumData.Artists = append(albumData.Artists, &Artist{Id: a.Artist.Id, Name: a.Name})
	}

	return albumData, nil
}

type MBZQueryResponse struct {
	Releases []struct {
		Id           string `json:"id"`
		Score        int    `json:"score"`
		ReleaseGroup struct {
			Id string `json:"id"`
		} `json:"release-group"`
		TrackCount int `json:"track-count"`
	} `json:"releases"`
}

func GetAlbumIds(album, artist string, trackCount int) (string, string, error) {
	pathElt := []string{"release"}
	queries := map[string]string{
		"fmt":   "json",
		"query": fmt.Sprintf("release:\"%s\" AND artist:\"%s\"", normalizeAlbumName(album), artist),
	}

	url := buildUrl(pathElt, queries)
	fmt.Println(url)
	data, err := getDataFromMbz[MBZQueryResponse]("GET", url, 8)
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
