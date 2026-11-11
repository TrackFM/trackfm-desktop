package utils

import (
	"bytes"
	"fmt"
	"image"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"

	"github.com/disintegration/imaging"
)

// 0 they are the same, 1 path is child of root, -1 path is parent of root, 2 unrelated
func PathPos(root, path string) int {
	sep := string(filepath.Separator)

	if root == path {
		return 0
	}

	if rel, err := filepath.Rel(root, path); err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+sep) {
		return -1
	}

	if rel, err := filepath.Rel(path, root); err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+sep) {
		return 1
	}

	return 2
}

var aufioFilesExt = map[string]bool{
	".mp3":  true,
	".flac": true,
	".m4a":  true,
	".ogg":  true,
	".opus": true,
	".wav":  true,
	".aac":  true,
}

func IsAudioFile(fileName string) bool {
	normalizedExt := strings.ToLower(filepath.Ext(fileName))
	return aufioFilesExt[normalizedExt]
}

var re = regexp.MustCompile(`^\d+`)

func SortAudioFiles(files []fs.DirEntry) {
	slices.SortFunc(files, func(a, b fs.DirEntry) int {
		na, _ := strconv.Atoi(re.FindString(a.Name()))
		nb, _ := strconv.Atoi(re.FindString(b.Name()))

		return na - nb
	})
}

func ImgToFile(data []byte, filePath string, width, height int) error {
	img, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return err
	}

	resized := imaging.Resize(img, width, height, imaging.Lanczos)

	out, err := os.Create(filePath)
	if err != nil {
		return err
	}
	defer out.Close()

	return imaging.Encode(out, resized, imaging.JPEG, imaging.JPEGQuality(85))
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

func ImgFromCache(playerBaseUrl string, imageID *string) *string {
	if imageID == nil || *imageID == "" {
		return nil
	}
	url := PlayerImage(playerBaseUrl, *imageID)
	return &url
}
