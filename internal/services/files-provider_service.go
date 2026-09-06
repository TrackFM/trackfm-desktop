package services

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"sync"
	"trackfm/db/generated"
	"trackfm/internal/db"
	"trackfm/internal/utils"

	"github.com/dhowden/tag"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type FolderScanErrorEventData struct {
	Id    string `json:"id"`
	Error string `json:"string,omitempty"`
}

func RegisterFilesProviderEvents() {
	application.RegisterEvent[string]("scan:folder:start")
	application.RegisterEvent[FolderScanErrorEventData]("scan:folder:error")
	application.RegisterEvent[string]("scan:folder:end")
}

type FilesProvider struct {
	app      *application.App
	db       *generated.Queries
	settings *SettingsService

	mu  sync.Mutex
	ctx context.Context
}

func NewFilesProviderService(app *application.App, db *generated.Queries, settingsService *SettingsService, ctx context.Context) *FilesProvider {
	return &FilesProvider{
		app,
		db,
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
	err := filepath.WalkDir(folderPath, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}

		if path == folderPath {
			return nil
		}

		if !d.IsDir() {
			return nil
		}

		entries, err := os.ReadDir(path)
		if err != nil {
			return err
		}

		audioFiles := make([]fs.DirEntry, 0, len(entries))
		for _, e := range entries {
			if !e.IsDir() && utils.IsAudioFile(e.Name()) {
				audioFiles = append(audioFiles, e)
			}
		}

		if len(audioFiles) == 0 {
			return filepath.SkipDir
		}

		f.app.Event.Emit("scan:folder:start", id)
		err = f.identifyAlbumFolder(path, audioFiles)
		if err != nil {
			fmt.Println(path, err)
			f.app.Event.Emit("scan:folder:error", FolderScanErrorEventData{Id: id, Error: err.Error()})
		} else {
			f.app.Event.Emit("scan:folder:end", id)
		}

		return filepath.SkipDir
	})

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
	var album *utils.AlbumData

	for i, f := range audioFiles {
		trackPath := filepath.Join(path, f.Name())
		file, _ := os.Open(trackPath)
		tags, err := tag.ReadFrom(file)
		if err != nil {
			return err
		}
		file.Close()

		if album == nil {
			rawTags := tags.Raw()

			MBZtags, err := utils.ParseMBZTags(rawTags)
			albumId, releaseGroupId := MBZtags.AlbumId, MBZtags.ReleaseGroupId

			if MBZtags.AlbumId == "" || MBZtags.ReleaseGroupId == "" {
				albumId, releaseGroupId, err = utils.GetAlbumIds(tags.Album(), tags.AlbumArtist(), len(audioFiles))
				if err != nil {
					fmt.Println(path, albumId, releaseGroupId)
					return err
				}
			}
			album, err = utils.GetAlbumData(albumId, releaseGroupId)
			if err != nil {
				return err
			}
		}

		trackNum, _ := tags.Track()
		if trackNum == 0 {
			trackNum = i + 1
		}
		discNum, _ := tags.Disc()
		if discNum == 0 {
			discNum = 1
		}

		key := trackKey{DiscNo: discNum, TrackNo: trackNum}
		if _, ok := tracksTable[key]; !ok {
			tracksTable[key] = trackPath
		}
	}

	return f.saveAlbumToDb(album, tracksTable)
}

func (f *FilesProvider) saveAlbumToDb(data *utils.AlbumData, tracksTable map[trackKey]string) error {
	f.mu.Lock()
	defer f.mu.Unlock()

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
