package utils

import (
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"strings"
)

const baseUrl = "https://musicbrainz.org/ws/2"

var client = &http.Client{
	Transport: &http.Transport{},
}

func getDataFromMbzId[T any](entity, id string, inc []string) (*T, error) {
	url := fmt.Sprintf("%s/%s/%s?fmt=json", baseUrl, entity, id)

	if len(inc) > 0 {
		url = fmt.Sprintf("%s&inc=%s", url, strings.Join(inc, "+"))
	}

	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, err
	}

	req.Header.Set("User-Agent", "TrackFM/0.0.1 ( https://trackfm.app/contact )")
	req.Header.Set("Accept", "application/json")
	response, err := client.Do(req)
	if err != nil {
		return nil, err
	}

	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("musicbrainz: unexpected status %s", response.Status)
	}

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
				return nil, fmt.Errorf("tag value is not a string")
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

type MBZReleaseResponse struct {
	Id           string `json:"id"`
	Title        string `json:"title"`
	ArtistCredit []struct {
		Name   string `json:"name"`
		Artist struct {
			Id string `json:"id"`
		} `json:"artist"`
	} `json:"artist-credit"`
	Media []struct {
		Tracks []struct {
			Number    string `json:"number"`
			Recording struct {
				Id    string `json:"id"`
				Title string `json:"title"`
			} `json:"recording"`
			Length string `json:"length"`
		} `json:"tracks"`
	} `json:"media"`
}

type AlbumData struct {
	Name string
}

func GetAlbumData(albumId, realeseGroupId string) (*AlbumData, error) {
	data, err := getDataFromMbzId[MBZReleaseResponse]("release", albumId, []string{"artist-credits", "recordings"})
	if err != nil {
		return nil, err
	}

	albumData := new(AlbumData)
	fmt.Println(data)

	return albumData, nil
}
