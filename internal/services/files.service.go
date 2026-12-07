package services

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"slices"
	"sync"
	"trackfm/db/generated"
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
	app           *application.App
	db            *generated.Queries
	task          *TaskService
	settings      *SettingsService
	notifications *NotificationsService

	mu  sync.Mutex
	ctx context.Context
}

func NewFilesProviderService(app *application.App, db *generated.Queries, taskService *TaskService, settingsService *SettingsService, notificationsService *NotificationsService, ctx context.Context) *FilesProvider {
	return &FilesProvider{
		app,
		db,
		taskService,
		settingsService,
		notificationsService,

		sync.Mutex{},
		ctx,
	}
}

func (f *FilesProvider) AddFolder(name, path string) error {
	settings, err := f.settings.GetSettings()
	if err != nil {
		return err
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
		Name:     name,
		Provider: player.Files,
		Url:      path,
	})

	if err := f.settings.SetSettings(*settings); err != nil {
		return err
	}

	go f.ScanFolder(srcId, path)

	return nil
}

func (f *FilesProvider) ScanFolder(id, folderPath string) error {
	f.app.Event.Emit("metadata:folder:start", id)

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
			f.app.Event.Emit("metadata:folder:error", FolderScanErrorEventData{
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
			Id:    utils.UuidV7(),
			Label: path.Base(p),
			Fn: func() error {
				album := files.IdentifyAlbumFolder(id, p, audioFiles, files.IdentifyOptions{
					Separator:   f.settings.settingsData.Metadata.Separator,
					CacheDir:    f.settings.cacheDir,
					CacheImages: f.settings.settingsData.Metadata.CacheImages,
				})

				if err := f.saveAlbumToDb(album); err != nil {
					return err
				}

				f.app.Event.Emit("metadata:album:identified")
				return nil
			},
		}
		f.task.QueueTask(tasks, task)

		return nil
	})

	f.task.Close(tasks)

	go func() {
		tasks.wg.Wait()
		f.app.Event.Emit("metadata:folder:end", id)
		f.notifications.CreateNotification("scan", "Scan Finished", fmt.Sprintf("Scan of folder %s ended", folderPath))
	}()

	if err != nil {
		f.app.Event.Emit("metadata:folder:error", FolderScanErrorEventData{
			Id:  id,
			Err: err.Error(),
		})
	}

	return err
}

func (f *FilesProvider) saveAlbumToDb(data *library.AlbumData) error {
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

	if err := f.db.RemoveArtists(f.ctx); err != nil {
		return err
	}

	return nil
}
