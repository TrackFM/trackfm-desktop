package utils

import (
	"io/fs"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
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
	".wma":  true,
	".alac": true,
	".aiff": true,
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
