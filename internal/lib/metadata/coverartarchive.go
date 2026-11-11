package metadata

import (
	"fmt"
	"net/http"
	"net/url"
)

var CaaUrl = &url.URL{
	Scheme: "https",
	Host:   "coverartarchive.org",
	Path:   "/release",
}

func GetCoverArtUrl(mbzid, size string) (string, error) {
	url := CaaUrl.JoinPath(mbzid, fmt.Sprintf("front-%s", size))

	req, err := http.NewRequest(http.MethodGet, url.String(), nil)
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
