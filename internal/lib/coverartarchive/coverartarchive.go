package coverartarchive

import (
	"fmt"
	"net/http"
	"net/url"
	"time"
)

var client = &http.Client{
	Timeout: 60 * time.Second,
	Transport: &http.Transport{
		ResponseHeaderTimeout: 45 * time.Second,
		IdleConnTimeout:       90 * time.Second,
	},
}

var CaaUrl = &url.URL{
	Scheme: "https",
	Host:   "coverartarchive.org",
	Path:   "/release",
}

func GetCoverArtUrl(mbzid string) (string, error) {
	url := CaaUrl.JoinPath(mbzid, "front-120")

	req, err := http.NewRequest("GET", url.String(), nil)
	if err != nil {
		return "", err
	}

	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("failed to get cover art: %d", resp.StatusCode)
	}

	return url.String(), nil
}
