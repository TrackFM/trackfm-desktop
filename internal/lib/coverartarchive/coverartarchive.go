package coverartarchive

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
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

func GetCoverArtUrl(mbzid, size string) (string, error) {
	url := CaaUrl.JoinPath(mbzid, fmt.Sprintf("front-%s", size))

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

func SaveImageToCache(url, cacheDir, imageName string) error {
	resp, err := http.Get(url)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to download image: %s", resp.Status)
	}

	imagePath := filepath.Join(cacheDir, "image", imageName)

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}

	if err := os.WriteFile(imagePath, body, 0644); err != nil {
		return err
	}

	return nil
}
