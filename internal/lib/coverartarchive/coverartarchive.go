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

func SaveImageToCache(url, cacheDir, imageName string) (string, error) {
	resp, err := http.Get(url)
	if err != nil {
		fmt.Println(err)
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		fmt.Println("failed to download")
		return "", fmt.Errorf("failed to download image: %s", resp.Status)
	}

	imagePath := filepath.Join(cacheDir, "image", imageName)

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		fmt.Println("failed to read")

		return "", err
	}

	if err := os.WriteFile(imagePath, body, 0644); err != nil {
		fmt.Println("failed to write")
		return "", err
	}

	return fmt.Sprintf("/image/%s", imageName), err
}
