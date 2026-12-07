package files

import (
	"fmt"
	"io/fs"
	"maps"
	"path/filepath"
	"slices"
	"strconv"
	"trackfm/internal/lib/library"
	"trackfm/internal/lib/metadata"
	"trackfm/internal/utils"

	tagsLib "trackfm/internal/lib/tags"
)

type IdentifyOptions struct {
	Separator   string
	CacheDir    string
	CacheImages bool
}

// IdentifyAlbumFolder reads audio tags and enriches the album with MusicBrainz metadata and artwork.
func IdentifyAlbumFolder(srcId, path string, audioFiles []fs.DirEntry, options IdentifyOptions) *library.AlbumData {
	var tags tagsLib.Tags
	var err error
	albumIdTable := map[string]int{}

	separator := options.Separator

	var album *library.AlbumData
	rawTracks := make([]*library.AlbumTrack, 0, len(audioFiles))

	for i, t := range audioFiles {
		trackPath := filepath.Join(path, t.Name())
		track := &library.AlbumTrack{
			SrcId:  srcId,
			Disc:   1,
			Number: i + 1,
			Title:  t.Name(),
			Path:   trackPath,
		}

		tags, err = tagsLib.ReadTags(trackPath)
		if err != nil {
			rawTracks = append(rawTracks, track)
			continue
		}

		track.Duration = tags.Duration()
		track.Specs = library.TrackSpec{
			BitRate:    tags.BitRate(),
			SampleRate: tags.SampleRate(),
			Channels:   tags.Channels(),
			Format:     tags.Format(),
		}

		if album == nil {
			album = &library.AlbumData{
				SrcId:       srcId,
				Path:        path,
				TracksCount: len(audioFiles),
				Name:        tags.Album(),
				Images:      &library.ImageDataAlbum{},
			}

			if tags.AlbumArtists() != "" {
				for _, a := range utils.ParseAlbumArtists(tags.AlbumArtists(), separator) {
					album.Artists = append(album.Artists, &library.Artist{SrcId: srcId, Name: a})
				}
			} else if tags.Artist() != "" {
				album.Artists = []*library.Artist{{SrcId: srcId, Name: tags.Artist()}}
			} else {
				album.Artists = []*library.Artist{{SrcId: srcId, Name: "Unknown Artist"}}
			}

			if year := tags.ReleaseDate(); year != "" {
				album.Date = year
			}
		}

		if disc, err := strconv.Atoi(tags.Disc()); err == nil {
			track.Disc = disc
		}
		if number, err := strconv.Atoi(tags.Track()); err == nil {
			track.Number = number
		}
		if title := tags.Title(); title != "" {
			track.Title = title
		}

		for _, a := range utils.ParseAlbumArtists(tags.Artist(), separator) {
			track.Artists = append(track.Artists, &library.Artist{SrcId: srcId, Name: a})
		}

		rawTracks = append(rawTracks, track)

		if mbzid := tags.MBZAlbumId(); mbzid != "" {
			albumIdTable[mbzid] += 1
		}
		if album.ReleaseGroupId == "" {
			album.ReleaseGroupId = tags.MBZReleaseGroupId()
		}
	}

	// TODO: if val on album tracks fetch from these
	// else if not & val on release group fetch from these
	// else text search from tags
	// if no result add raw

	albumIdsInc := slices.Collect(maps.Values(albumIdTable))
	albumId := ""

	if len(albumIdsInc) > 0 {
		albumCandidate := slices.Max(albumIdsInc)

		for k, v := range albumIdTable {
			if v == albumCandidate {
				albumId = k
			}
		}
	}

	if albumId != "" {
		return mbzIdToAlbum(albumId, srcId, rawTracks, album, tags.Image(), options)
	}

	supposedArtist := ""
	parsedArtists := utils.ParseAlbumArtists(tags.AlbumArtists(), separator)
	if len(parsedArtists) == 0 {
		artistFromTrack := utils.ParseAlbumArtists(tags.Artist(), separator)
		if len(artistFromTrack) > 0 {
			supposedArtist = artistFromTrack[0]
		}
	} else {
		supposedArtist = parsedArtists[0]
	}

	if tags.Album() != "" {
		searchedAlbumId, releaseGroupId, err := metadata.GetAlbumIds(tags.Album(), supposedArtist, album.TracksCount)

		if err == nil && searchedAlbumId != "" {
			if releaseGroupId != "" {
				album.ReleaseGroupId = releaseGroupId
			}
			return mbzIdToAlbum(searchedAlbumId, srcId, rawTracks, album, tags.Image(), options)
		}
	}

	album.Tracks = rawTracks
	if album.Name == "" {
		album.Name = filepath.Base(path)
	}
	handleLyrics(album)
	handleAlbumPicture("", album.Images, tags.Image(), options)

	return album
}

func mbzIdToAlbum(mbzid, srcId string, rawTracks []*library.AlbumTrack, album *library.AlbumData, picture []byte, options IdentifyOptions) *library.AlbumData {
	albumData, err := metadata.GetAlbumData(mbzid)

	if err == nil {
		for _, track := range rawTracks {
			track.SrcId = srcId

			for _, t := range albumData.Tracks {
				if track.Disc == t.Disc && track.Number == t.Number {
					track.Mbzid = t.Id
					track.Duration = t.Duration
					track.Artists = t.Artists
					for _, artist := range track.Artists {
						artist.SrcId = srcId
						artist.Mbzid = artist.Id
					}

					break
				}
			}

			album.Tracks = append(album.Tracks, track)
		}

		handleAlbumPicture(mbzid, album.Images, picture, options)

		album.Mbzid = mbzid
		if albumData.ReleaseGroupId != "" {
			album.ReleaseGroupId = albumData.ReleaseGroupId
		}
		album.Artists = albumData.Artists
		for _, artist := range album.Artists {
			artist.SrcId = srcId
			artist.Mbzid = artist.Id
			artistData, err := metadata.GetArtistData(artist.Id)
			if err != nil {
				continue
			}

			artist.Mbzid = artistData.Id
			artist.Name = artistData.Name
			artist.Images = artistData.Images

			handleArtistPictures(artistData.Id, artist.Images, options)
		}
		album.Date = albumData.Date

		if album.Name == "" {
			if albumData.Name != "" {
				album.Name = albumData.Name
			} else {
				album.Name = filepath.Base(album.Path)
			}
		}

	}

	handleLyrics(album)

	return album
}

func handleLyrics(album *library.AlbumData) {
	for _, t := range album.Tracks {
		if lyrics, err := metadata.GetLyrics(album.Name, *t); err == nil {
			t.Lyrics = *lyrics
		}
	}
}

func handleAlbumPicture(mbzid string, images *library.ImageDataAlbum, pictureData []byte, options IdentifyOptions) {
	// TODO: maybe do not save embedded img on file but read when asking for it direclty
	if len(pictureData) > 0 {
		imgId := utils.UuidV7()
		if mbzid != "" {
			imgId = mbzid
		}

		if err := utils.ImgToFile(pictureData, filepath.Join(options.CacheDir, "image", fmt.Sprintf("thumbnail-%s", imgId)), 500, 500); err == nil {
			images.SavedThumbnailUrl = fmt.Sprintf("thumbnail-%s", imgId)
		}

		if err := utils.ImgToFile(pictureData, filepath.Join(options.CacheDir, "image", fmt.Sprintf("cover-%s", imgId)), 1200, 1200); err == nil {
			images.SavedCoverUrl = fmt.Sprintf("cover-%s", imgId)
		}
	}

	if mbzid != "" {
		if images.SavedThumbnailUrl == "" {
			albumImage500, err := metadata.GetCoverArtUrl(mbzid, "500")
			if err == nil && albumImage500 != "" {
				images.ThumbnailUrl = albumImage500
				if options.CacheImages {
					if err := utils.SaveImageToCache(albumImage500, options.CacheDir, fmt.Sprintf("thumbnail-%s", mbzid)); err == nil {
						images.SavedThumbnailUrl = fmt.Sprintf("thumbnail-%s", mbzid)
					}
				}
			}
		}

		if images.SavedCoverUrl == "" {
			albumImage1200, err := metadata.GetCoverArtUrl(mbzid, "1200")
			if err == nil && albumImage1200 != "" {
				images.CoverUrl = albumImage1200
				if options.CacheImages {
					if err := utils.SaveImageToCache(albumImage1200, options.CacheDir, fmt.Sprintf("cover-%s", mbzid)); err == nil {
						images.SavedCoverUrl = fmt.Sprintf("cover-%s", mbzid)
					}
				}
			}
		}
	}
}

func handleArtistPictures(mbzid string, images *library.ImageDataArtist, options IdentifyOptions) {
	if images == nil || !options.CacheImages {
		return
	}

	if images.PrimaryUrl != "" {
		imageName := fmt.Sprintf("primary-%s", mbzid)
		if err := utils.SaveImageToCache(images.PrimaryUrl, options.CacheDir, imageName); err == nil {
			images.SavedPrimaryUrl = imageName
		}
	}

	if images.LogoUrl != "" {
		imageName := fmt.Sprintf("logo-%s", mbzid)
		if err := utils.SaveImageToCache(images.LogoUrl, options.CacheDir, imageName); err == nil {
			images.SavedLogoUrl = imageName
		}
	}

	if images.FanartUrl != "" {
		imageName := fmt.Sprintf("fanart-%s", mbzid)
		if err := utils.SaveImageToCache(images.FanartUrl, options.CacheDir, imageName); err == nil {
			images.SavedFanartUrl = imageName
		}
	}
}
