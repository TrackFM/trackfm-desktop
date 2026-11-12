package utils

import (
	"fmt"
	"net/url"
	"strconv"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

// item identifier to access it
func ItemUri(serverUrl string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, item.GetId(), item.GetServerId())
}

// item url to consumme it
func ItemUrl(serverUrl, token string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/Items/%s/Download?apiKey=%s",
		serverUrl, item.GetId(), url.QueryEscape(token))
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
