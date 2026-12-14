package services

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"slices"
	"sync"
	"trackfm/internal/lib/db"
	"trackfm/internal/lib/library"
	"trackfm/internal/lib/player"
	"trackfm/internal/lib/sources/files"
	"trackfm/internal/utils"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type FolderScanErrorEventData struct {
	Id  string `json:"id"`
	Err string `json:"err"`
}

type FileDropsEventData struct {
	TargetId string        `json:"targetId"`
	Files    []FileDropped `json:"files"`
}

type FileDropped struct {
	Base string `json:"base"`
	Path string `json:"path"`
}

func RegisterFilesProviderEvents() {
	application.RegisterEvent[string]("metadata:folder:start")
	application.RegisterEvent[FolderScanErrorEventData]("metadata:folder:error")
	application.RegisterEvent[string]("metadata:folder:end")

	application.RegisterEvent[application.Void]("metadata:album:identified")
	application.RegisterEvent[FileDropsEventData]("files:dropped")
}

type FilesProvider struct {
	app *App

	mu sync.Mutex
}

func NewFilesProviderService(app *App) *FilesProvider {
	return &FilesProvider{
		app,

		sync.Mutex{},
	}
}

func (f *FilesProvider) AddFolder(name, path string) error {
	Settings, err := f.app.Settings.GetSettings()
	if err != nil {
		return err
	}

	for i := 0; i < len(Settings.Sources); i++ {
		s := Settings.Sources[i]
		if s.Provider != player.Files {
			continue
		}
		switch utils.PathPos(s.Url, path) {
		case 0:
			return errors.New("local folder already configured as a music source")
		case 1:
			Settings.Sources = slices.Delete(Settings.Sources, i, i+1)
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
	Settings.Sources = append(Settings.Sources, MusicSource{
		Id:       srcId,
		Name:     name,
		Provider: player.Files,
		Url:      path,
	})

	if err := f.app.Settings.SetSettings(*Settings); err != nil {
		return err
	}

	go f.ScanFolder(srcId, path)

	return nil
}

func (f *FilesProvider) ScanFolder(id, folderPath string) error {
	f.app.Core.Event.Emit("metadata:folder:start", id)

	Tasks := f.app.Task.NewTaskGroup(id, fmt.Sprintf("Scanning folder %s", folderPath), 1)
	f.app.Task.Start(Tasks)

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
			f.app.Core.Event.Emit("metadata:folder:error", FolderScanErrorEventData{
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

		Task := &Task{
			Id:    utils.UuidV7(),
			Label: path.Base(p),
			Fn: func() error {
				album := files.IdentifyAlbumFolder(id, p, audioFiles, files.IdentifyOptions{
					Separator:   f.app.Settings.settingsData.Metadata.Separator,
					CacheDir:    f.app.Settings.cacheDir,
					CacheImages: f.app.Settings.settingsData.Metadata.CacheImages,
				})

				if err := f.saveAlbumToDb(album); err != nil {
					return err
				}

				f.app.Core.Event.Emit("metadata:album:identified")
				return nil
			},
		}
		f.app.Task.QueueTask(Tasks, Task)

		return nil
	})

	f.app.Task.Close(Tasks)

	go func() {
		Tasks.wg.Wait()
		f.app.Core.Event.Emit("metadata:folder:end", id)
		f.app.Notifications.CreateNotification("scan", "Scan Finished", fmt.Sprintf("Scan of folder %s ended", folderPath))
	}()

	if err != nil {
		f.app.Core.Event.Emit("metadata:folder:error", FolderScanErrorEventData{
			Id:  id,
			Err: err.Error(),
		})
	}

	return err
}

func (f *FilesProvider) saveAlbumToDb(data *library.AlbumData) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	id, err := db.UpsertAlbum(f.app.DB, f.app.Ctx, data)
	if err != nil {
		return err
	}
	if err := db.UpsertTracks(f.app.DB, f.app.Ctx, id, data.Tracks); err != nil {
		return err
	}

	return nil
}

func (f *FilesProvider) RevealInExplorer(path string) error {
	return f.app.Core.Env.OpenFileManager(path, true)
}

func (f *FilesProvider) Rescan(id string) error {
	return nil
}

func (f *FilesProvider) RemoveLocalFolder(srcId string) error {
	if err := f.app.Settings.RemoveSource(srcId); err != nil {
		return err
	}

	if err := f.app.DB.RemoveTracksFromSource(f.app.Ctx, srcId); err != nil {
		return err
	}

	if err := f.app.DB.RemoveAlbumsFromSource(f.app.Ctx, srcId); err != nil {
		return err
	}

	if err := f.app.DB.RemoveArtists(f.app.Ctx); err != nil {
		return err
	}

	return nil
}
