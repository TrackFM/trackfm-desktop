package services

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"maps"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strconv"
	"sync"
	"trackfm/db/generated"
	"trackfm/internal/lib/coverartarchive"
	"trackfm/internal/lib/db"
	"trackfm/internal/lib/musicbrainz"
	"trackfm/internal/lib/player"
	"trackfm/internal/utils"

	tagsLib "trackfm/internal/lib/tags"

	"github.com/google/uuid"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type FolderScanErrorEventData struct {
	Id  string `json:"id"`
	Err string `json:"err"`
}

func RegisterFilesProviderEvents() {
	application.RegisterEvent[string]("scan:folder:start")
	application.RegisterEvent[FolderScanErrorEventData]("scan:folder:error")
	application.RegisterEvent[string]("scan:folder:end")
}

type FilesProvider struct {
	app      *application.App
	db       *generated.Queries
	task     *TaskService
	settings *SettingsService

	mu  sync.Mutex
	ctx context.Context
}

func NewFilesProviderService(app *application.App, db *generated.Queries, taskService *TaskService, settingsService *SettingsService, ctx context.Context) *FilesProvider {
	return &FilesProvider{
		app,
		db,
		taskService,
		settingsService,

		sync.Mutex{},
		ctx,
	}
}

func (f *FilesProvider) AddFolder() error {
	settings, err := f.settings.GetSettings()
	if err != nil {
		return err
	}

	path, err := f.app.Dialog.OpenFile().
		CanChooseDirectories(true).
		CanChooseFiles(false).
		SetTitle("Select Local Music Folder").
		PromptForSingleSelection()

	// on cancel, path is empty, so we ignore it
	if path == "" {
		return nil
	}

	for i := 0; i < len(settings.Sources); i++ {
		s := settings.Sources[i]
		if s.Provider != player.Files {
			continue
		}
		switch utils.PathPos(s.Url, path) {
		case 0:
			return errors.New("local folder already configured as a music source")
		case 1:
			settings.Sources = slices.Delete(settings.Sources, i, i+1)
			i--
		case -1:
			return fmt.Errorf("path is already included with source %s", s.Name)
		}
	}

	pathStat, err := os.Stat(path)
	if err != nil {
		if os.IsNotExist(err) {
			return errors.New("provided path does not exist")
		} else {
			return err
		}
	}

	if !pathStat.IsDir() {
		return errors.New("given path is not a valid folder")
	}

	srcId := utils.UuidV7()
	settings.Sources = append(settings.Sources, MusicSource{
		Id:       srcId,
		Provider: player.Files,
		Name:     pathStat.Name(),
		Url:      path,
	})

	if err := f.settings.SetSettings(*settings); err != nil {
		return err
	}

	go f.ScanFolder(srcId, path)

	return nil
}

func (f *FilesProvider) ScanFolder(id, folderPath string) error {
	f.app.Event.Emit("scan:folder:start", id)

	tasks := f.task.NewTaskGroup(id, fmt.Sprintf("Scanning folder %s", folderPath), 1)
	f.task.Start(tasks)

	err := filepath.WalkDir(folderPath, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}

		if p == folderPath {
			return nil
		}

		if !d.IsDir() {
			return nil
		}

		entries, err := os.ReadDir(p)
		if err != nil {
			f.app.Event.Emit("scan:folder:error", FolderScanErrorEventData{
				Id:  id,
				Err: err.Error(),
			})
			return nil
		}

		audioFiles := make([]fs.DirEntry, 0, len(entries))
		for _, e := range entries {
			if !e.IsDir() && utils.IsAudioFile(e.Name()) {
				audioFiles = append(audioFiles, e)
			}
		}

		if len(audioFiles) == 0 {
			return nil
		}

		utils.SortAudioFiles(audioFiles)

		task := &Task{
			Id:    uuid.NewString(),
			Label: path.Base(p),
			Fn: func() error {
				return f.identifyAlbumFolder(id, p, audioFiles)
			},
		}
		f.task.QueueTask(tasks, task)

		return nil
	})

	go func() {
		tasks.wg.Wait()
		f.app.Event.Emit("scan:folder:end", id)
	}()

	if err != nil {
		f.app.Event.Emit("scan:folder:error", FolderScanErrorEventData{
			Id:  id,
			Err: err.Error(),
		})
	}

	return err
}

func (f *FilesProvider) identifyAlbumFolder(srcId, path string, audioFiles []fs.DirEntry) error {
	var tags tagsLib.Tags
	var err error
	albumIdTable := map[string]int{}

	separator := f.settings.settingsData.Metadata.Separator

	var album *musicbrainz.AlbumData
	rawTracks := make([]*musicbrainz.AlbumTrack, 0, len(audioFiles))

	for i, t := range audioFiles {
		trackPath := filepath.Join(path, t.Name())
		track := &musicbrainz.AlbumTrack{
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
		track.Specs = musicbrainz.TrackSpec{
			BitRate:    tags.BitRate(),
			BitDepth:   tags.BitDepth(),
			SampleRate: tags.SampleRate(),
			Channels:   tags.Channels(),
			Format:     tags.Format(),
		}

		if album == nil {
			album = &musicbrainz.AlbumData{
				SrcId:       srcId,
				Path:        path,
				TracksCount: len(audioFiles),
				Name:        tags.Album(),
				Images:      &musicbrainz.ImageData{},
			}

			if tags.AlbumArtists() != "" {
				for _, a := range utils.ParseAlbumArtists(tags.AlbumArtists(), separator) {
					album.Artists = append(album.Artists, &musicbrainz.Artist{SrcId: srcId, Name: a})
				}
			} else if tags.Artist() != "" {
				album.Artists = []*musicbrainz.Artist{{SrcId: srcId, Name: tags.Artist()}}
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
			track.Artists = append(track.Artists, &musicbrainz.Artist{SrcId: srcId, Name: a})
		}

		rawTracks = append(rawTracks, track)

		if mbzid := tags.MBZAlbumId(); mbzid != "" {
			albumIdTable[mbzid] += 1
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
		albumData, err := musicbrainz.GetAlbumData(albumId)

		if err == nil {
			for _, track := range rawTracks {
				track.SrcId = srcId

				for _, t := range albumData.Tracks {
					if track.Disc == t.Disc && track.Number == t.Number {
						track.Id = t.Id
						track.Duration = t.Duration
						track.Artists = t.Artists
						for _, artist := range track.Artists {
							artist.SrcId = srcId
						}

						break
					}
				}

				album.Tracks = append(album.Tracks, track)
			}

			f.handlePicture(albumId, album, tags.Image())

			album.Id = albumId
			album.Artists = albumData.Artists
			for _, artist := range album.Artists {
				artist.SrcId = srcId
			}
			album.Date = albumData.Date

			if album.Name == "" {
				album.Name = albumData.Name
			}

			return f.saveAlbumToDb(album)
		}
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

	searchedAlbumId, _, err := musicbrainz.GetAlbumIds(tags.Album(), supposedArtist, album.TracksCount)

	if err == nil && searchedAlbumId != "" {
		albumData, err := musicbrainz.GetAlbumData(searchedAlbumId)

		if err == nil {
			for _, track := range rawTracks {
				track.SrcId = srcId

				for _, t := range albumData.Tracks {
					if track.Disc == t.Disc && track.Number == t.Number {
						track.Id = t.Id
						track.Duration = t.Duration
						track.Artists = t.Artists
						for _, artist := range track.Artists {
							artist.SrcId = srcId
						}

						break
					}
				}

				album.Tracks = append(album.Tracks, track)
			}

			f.handlePicture(searchedAlbumId, album, tags.Image())

			album.Id = searchedAlbumId
			album.Artists = albumData.Artists
			for _, artist := range album.Artists {
				artist.SrcId = srcId
			}
			album.Date = albumData.Date

			if album.Name == "" {
				album.Name = albumData.Name
			}

			return f.saveAlbumToDb(album)
		}
	}

	album.Tracks = rawTracks

	f.handlePicture("", album, tags.Image())

	return f.saveAlbumToDb(album)
}

func (f *FilesProvider) saveAlbumToDb(data *musicbrainz.AlbumData) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	id, err := db.UpsertAlbum(f.db, f.ctx, data)
	if err != nil {
		return err
	}
	if err := db.UpsertTracks(f.db, f.ctx, id, data.Tracks); err != nil {
		return err
	}

	return nil
}

func (f *FilesProvider) handlePicture(mbzid string, album *musicbrainz.AlbumData, pictureData []byte) {

	if len(pictureData) > 0 {
		imgId := uuid.NewString()
		if mbzid != "" {
			imgId = mbzid
		}

		if err := utils.ImgToFile(pictureData, filepath.Join(f.settings.cacheDir, "image", fmt.Sprintf("thumbnail-%s", imgId)), 500, 500); err == nil {
			album.Images.SavedThumbnailUrl = fmt.Sprintf("thumbnail-%s", imgId)
		}

		if err := utils.ImgToFile(pictureData, filepath.Join(f.settings.cacheDir, "image", fmt.Sprintf("cover-%s", imgId)), 1200, 1200); err == nil {
			album.Images.SavedCoverUrl = fmt.Sprintf("cover-%s", imgId)
		}
	}

	if mbzid != "" {
		if album.Images.SavedThumbnailUrl == "" {
			albumImage500, err := coverartarchive.GetCoverArtUrl(mbzid, "500")
			if err == nil && albumImage500 != "" {
				album.Images.ThumbnailUrl = albumImage500
				if f.settings.settingsData.Metadata.CacheImages {
					if err := coverartarchive.SaveImageToCache(albumImage500, f.settings.cacheDir, fmt.Sprintf("thumbnail-%s", mbzid)); err == nil {
						album.Images.SavedThumbnailUrl = fmt.Sprintf("thumbnail-%s", mbzid)
					}
				}
			}
		}

		if album.Images.SavedCoverUrl == "" {
			albumImage1200, err := coverartarchive.GetCoverArtUrl(mbzid, "1200")
			if err == nil && albumImage1200 != "" {
				album.Images.CoverUrl = albumImage1200
				if f.settings.settingsData.Metadata.CacheImages {
					if err := coverartarchive.SaveImageToCache(albumImage1200, f.settings.cacheDir, fmt.Sprintf("cover-%s", mbzid)); err == nil {
						album.Images.SavedCoverUrl = fmt.Sprintf("cover-%s", mbzid)
					}
				}
			}
		}
	}
}

func (f *FilesProvider) RevealInExplorer(path string) error {
	return f.app.Env.OpenFileManager(path, true)
}

func (f *FilesProvider) Rescan(id string) error {
	return nil
}

func (f *FilesProvider) RemoveLocalFolder(srcId string) error {

	if err := f.settings.RemoveSource(srcId); err != nil {
		return err
	}

	if err := f.db.RemoveTracksFromSource(f.ctx, srcId); err != nil {
		return err
	}

	if err := f.db.RemoveAlbumsFromSource(f.ctx, srcId); err != nil {
		return err
	}

	if err := f.db.RemoveArtistsFromSource(f.ctx, srcId); err != nil {
		return err
	}

	return nil
}
