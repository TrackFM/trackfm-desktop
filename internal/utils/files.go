package utils

import (
	"bytes"
	"image"
	"io/fs"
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
