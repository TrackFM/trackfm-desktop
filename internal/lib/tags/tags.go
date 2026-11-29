package tags

import (
	"strings"

	"go.senan.xyz/taglib"
)

type Tags struct {
	data       map[string][]string
	properties taglib.Properties
	img        []byte
}

func (t Tags) Debug() map[string][]string {
	return t.data
}

func ReadTags(path string) (Tags, error) {
	data, err := taglib.ReadTags(path)
	if err != nil {
		return Tags{}, err
	}

	props, err := taglib.ReadProperties(path)
	if err != nil {
		return Tags{}, err
	}

	img, err := taglib.ReadImage(path)
	if err != nil {
		return Tags{}, err
	}

	return Tags{
		data,
		props,
		img,
	}, nil
}

func (t Tags) Album() string {
	data, ok := t.data[taglib.Album]
	if !ok || len(data) == 0 {
		return ""
	}

	return strings.TrimSpace(data[0])
}

func (t Tags) Title() string {
	data, ok := t.data[taglib.Title]
	if !ok || len(data) == 0 {
		return ""
	}

	return strings.TrimSpace(data[0])
}

func (t Tags) AlbumArtists() string {
	data, ok := t.data[taglib.AlbumArtist]
	if !ok || len(data) == 0 {
		return ""
	}

	return strings.TrimSpace(data[0])
}

func (t Tags) Artist() string {
	data, ok := t.data[taglib.Artist]
	if !ok || len(data) == 0 {
		return ""
	}

	return strings.TrimSpace(data[0])
}

func (t Tags) ReleaseDate() string {
	data, ok := t.data[taglib.ReleaseDate]
	if !ok || len(data) == 0 {
		return ""
	}

	return data[0]
}

func (t Tags) Disc() string {
	data, ok := t.data[taglib.DiscNumber]
	if !ok || len(data) == 0 {
		return ""
	}

	return data[0]
}

func (t Tags) Track() string {
	data, ok := t.data[taglib.TrackNumber]
	if !ok || len(data) == 0 {
		return ""
	}

	return data[0]
}

func (t Tags) MBZAlbumId() string {
	data, ok := t.data[taglib.MusicBrainzAlbumID]
	if !ok || len(data) == 0 {
		return ""
	}

	return data[0]
}

func (t Tags) MBZReleaseGroupId() string {
	data, ok := t.data[taglib.MusicBrainzReleaseGroupID]
	if !ok || len(data) == 0 {
		return ""
	}

	return data[0]
}

func (t Tags) Image() []byte {
	return t.img
}

func (t Tags) Duration() int {
	return int(t.properties.Length.Milliseconds())
}

func (t Tags) BitRate() int64 {
	return int64(t.properties.BitRate) * 1000
}

func (t Tags) SampleRate() int64 {
	return int64(t.properties.SampleRate)
}

func (t Tags) Channels() int64 {
	return int64(t.properties.Channels)
}

func (t Tags) Format() string {
	return t.properties.Format
}
