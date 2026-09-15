package services

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"slices"
	"sort"
	"strconv"
	"sync"
	"trackfm/db/generated"
	"trackfm/internal/lib/coverartarchive"
	"trackfm/internal/lib/db"
	"trackfm/internal/lib/musicbrainz"
	"trackfm/internal/utils"

	"github.com/dhowden/tag"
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

func (f *FilesProvider) AddFolder(id string) error {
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
		if s.Provider != files {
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

	settings.Sources = append(settings.Sources, MusicSource{
		Provider: files,
		Name:     pathStat.Name(),
		Url:      path,
	})

	if err := f.settings.SetSettings(*settings); err != nil {
		return err
	}

	go f.ScanFolder(id, path)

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

		task := &Task{
			Id:    uuid.NewString(),
			Label: path.Base(p),
			Fn: func() error {
				fmt.Println("processing", p)
				return f.identifyAlbumFolder(p, audioFiles)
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

type trackKey struct {
	DiscNo  int
	TrackNo int
}

func (f *FilesProvider) identifyAlbumFolder(path string, audioFiles []fs.DirEntry) error {
	sort.Slice(audioFiles, func(i, j int) bool {
		return audioFiles[i].Name() < audioFiles[j].Name()
	})

	tracksTable := map[trackKey]string{}
	var album *musicbrainz.AlbumData

	for i, a := range audioFiles {
		trackPath := filepath.Join(path, a.Name())
		file, err := os.Open(trackPath)
		if err != nil {
			continue
		}

		tags, err := tag.ReadFrom(file)
		file.Close()
		if err != nil {
			continue
		}

		trackNum, _ := tags.Track()
		if trackNum == 0 {
			trackNum = i + 1
		}
		discNum, _ := tags.Disc()
		if discNum == 0 {
			discNum = 1
		}

		if album == nil {
			separator := ";"
			settings, err := f.settings.GetSettings()
			if err == nil {
				separator = settings.MetadataSeparator
			}

			rawTags := tags.Raw()

			MBZtags, err := musicbrainz.ParseTags(rawTags)
			albumId, releaseGroupId := MBZtags.AlbumId, MBZtags.ReleaseGroupId

			if MBZtags.AlbumId == "" || MBZtags.ReleaseGroupId == "" {
				supposedArtist := ""
				artists := utils.ParseAlbumArtists(tags.AlbumArtist(), separator)
				if len(artists) == 0 {
					supposedArtist = utils.ParseAlbumArtists(tags.Artist(), separator)[0]
				} else {
					supposedArtist = artists[0]
				}

				albumId, releaseGroupId, _ = musicbrainz.GetAlbumIds(tags.Album(), supposedArtist, len(audioFiles))
			}

			var albumImage string
			var albumErr error
			if albumId != "" {
				album, albumErr = musicbrainz.GetAlbumData(albumId, releaseGroupId)
				albumImage, err = coverartarchive.GetCoverArtUrl(albumId)
				if albumImage != "" {
					album.Image = albumImage
				}
			}

			// if no data / error fallback on tags data
			if album == nil || albumErr != nil {
				artists := []*musicbrainz.Artist{}

				for _, a := range utils.ParseAlbumArtists(tags.AlbumArtist(), separator) {
					artists = append(artists, &musicbrainz.Artist{Name: a})
				}

				album = &musicbrainz.AlbumData{
					Date:    strconv.Itoa(tags.Year()),
					Name:    tags.Album(),
					Artists: artists,
				}

				tracks := make([]*musicbrainz.AlbumTrack, 0, len(audioFiles))

				trackArtists := []*musicbrainz.Artist{}

				for _, a := range utils.ParseAlbumArtists(tags.Artist(), separator) {
					trackArtists = append(trackArtists, &musicbrainz.Artist{Name: a})
				}

				tracks = append(tracks, &musicbrainz.AlbumTrack{
					Disc:    discNum,
					Number:  trackNum,
					Title:   tags.Album(),
					Artists: trackArtists,
				})

				album.Tracks = tracks
			}

			if albumImage == "" {
				album.Image = utils.BuildDataURL(tags.Picture())
			}
		}

		key := trackKey{DiscNo: discNum, TrackNo: trackNum}
		if _, ok := tracksTable[key]; !ok {
			tracksTable[key] = trackPath
		}
	}

	album.Path = path

	return f.saveAlbumToDb(album, tracksTable)
}

func (f *FilesProvider) saveAlbumToDb(data *musicbrainz.AlbumData, tracksTable map[trackKey]string) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	fmt.Println("saving", data.Name, data.Id)

	for _, t := range data.Tracks {
		disc := t.Disc
		if disc == 0 {
			disc = 1
		}
		trackPath, ok := tracksTable[trackKey{DiscNo: disc, TrackNo: t.Number}]
		if !ok {
			continue
		}
		t.Path = trackPath
	}

	id, err := db.UpsertAlbum(f.db, f.ctx, data)
	if err != nil {
		fmt.Println(err)
		return err
	}
	if err := db.UpsertTracks(f.db, f.ctx, id, data.Tracks); err != nil {
		fmt.Println(err)
		return err
	}

	return nil
}

func (f *FilesProvider) GetAlbums() ([]generated.Album, error) {
	return f.db.GetAlbums(f.ctx)
}

func (f *FilesProvider) GetAlbumTracks(albumId int64) ([]generated.Track, error) {
	return f.db.GetTracksFromAlbum(f.ctx, sql.NullInt64{Int64: albumId, Valid: true})
}
