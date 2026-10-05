package utils

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
)

type ipApiResponse struct {
	Ip      string `json:"ip"`
	City    string `json:"city"`
	Region  string `json:"region"`
	Country string `json:"country"`
}

func GetPublicIp() (*ipApiResponse, error) {
	resp, err := http.Get("https://ipinfo.io/json")
	if err != nil {
		return nil, err
	}

	body := new(ipApiResponse)
	if err := json.NewDecoder(resp.Body).Decode(body); err != nil {
		return nil, errors.New("failed to decode body")
	}

	return body, nil
}

func JellyfinDefaultHeader(token string) map[string]string {
	fallback := map[string]string{"Authorization": `MediaBrowser Client="TrackFM", Device="unknown", DeviceId="01a0ed5a-e5af-76ef-bc79-86e8571b20e4", Version="dev", Token=""`}

	hostname, err := os.Hostname()
	if err != nil {
		return fallback
	}

	return map[string]string{"Authorization": fmt.Sprintf(`MediaBrowser Client="TrackFM", Device="%s", DeviceId="01a0ed5a-e5af-76ef-bc79-86e8571b20e4", Version="dev", Token="%s`, hostname, token)}
}
