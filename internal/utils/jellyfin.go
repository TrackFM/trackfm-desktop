package utils

import (
	"fmt"
	"net/url"
	"strconv"
	"strings"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

// item identifier to access it
func ItemUri(serverUrl string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, item.GetId(), item.GetServerId())
}

func ItemUrl(serverUrl, token string, item jellyfin.BaseItemDto) string {
	q := url.Values{}
	q.Set("static", "true")
	q.Set("api_key", token)

	return fmt.Sprintf("%s/Audio/%s/stream?%s", serverUrl, item.GetId(), q.Encode())
}

func JellyfinImageUrl(baseUrl, id, imageType, tag string, index, width int) string {
	if id == "" || imageType == "" {
		return ""
	}

	imgUrl, err := url.Parse(baseUrl)
	if err != nil {
		return ""
	}

	imgUrl = imgUrl.JoinPath("Items", id, "Images", imageType)
	if imageType == "Backdrop" {
		imgUrl = imgUrl.JoinPath(strconv.Itoa(index))
	}

	q := imgUrl.Query()
	q.Set("maxWidth", strconv.Itoa(width))
	q.Set("quality", "90")
	if tag != "" {
		q.Set("tag", tag)
	}
	imgUrl.RawQuery = q.Encode()

	return imgUrl.String()
}

func ParseJellyfinPath(path string) (string, string, string) {
	parts := strings.Split(path, "jellyfin://")

	ids := strings.Split(parts[1], "/")

	trackid := ""
	if len(ids) == 3 {
		trackid = ids[2]
	}

	return ids[0], ids[1], trackid
}
