package metadata

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"
)

// TheAudioDB's public v1 API supports artist lookups by MusicBrainz ID.
var TheAudioDBUrl = &url.URL{
	Scheme: "https",
	Host:   "www.theaudiodb.com",
	Path:   "/api/v1/json/123",
}

type audioDBArtistResponse struct {
	Artists []struct {
		Thumb  string `json:"strArtistThumb"`
		Logo   string `json:"strArtistLogo"`
		Fanart string `json:"strArtistFanart"`
	} `json:"artists"`
}

func GetArtistImages(mbzid string) *library.ImageDataArtist {
	if strings.TrimSpace(mbzid) == "" {
		return nil
	}

	url := utils.BuildUrl(TheAudioDBUrl, []string{"artist-mb.php"}, map[string]string{"i": mbzid})
	req, err := utils.BuildRequest(http.MethodGet, url, nil)
	if err != nil {
		fmt.Println("TheAudioDB:", err)
		return nil
	}

	response, err := client.Do(req)
	if err != nil {
		fmt.Println("TheAudioDB:", err)
		return nil
	}
	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		fmt.Printf("TheAudioDB: artist lookup failed: %s\n", response.Status)
		return nil
	}

	var data audioDBArtistResponse
	if err := json.NewDecoder(response.Body).Decode(&data); err != nil {
		fmt.Println("TheAudioDB:", err)
		return nil
	}

	if len(data.Artists) == 0 {
		return nil
	}

	artist := data.Artists[0]
	return &library.ImageDataArtist{
		PrimaryUrl: artist.Thumb,
		LogoUrl:    artist.Logo,
		FanartUrl:  artist.Fanart,
	}
}
