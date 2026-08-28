package services

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"trackfm/internal/utils"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type FilesProvider struct {
	app      *application.App
	settings *SettingsService
}

func NewFilesProviderService(app *application.App, settingsService *SettingsService) *FilesProvider {
	return &FilesProvider{
		app,
		settingsService,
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

	for _, s := range settings.Sources {
		if s.Provider == files {
			switch utils.PathPos(s.Url, path) {
			case 0:
				return fmt.Errorf("local folder already configured as a music source")
			case 1:
				idx := slices.Index(settings.Sources, s)
				settings.Sources = slices.Delete(settings.Sources, idx, idx+1)
			case -1:
				return fmt.Errorf("path is already included with source %s", s.Name)
			}
		}
	}

	pathStat, err := os.Stat(path)
	if err != nil {
		if os.IsNotExist(err) {
			return fmt.Errorf("provided path does not exist")
		} else {
			return err
		}
	}

	if !pathStat.IsDir() {
		return fmt.Errorf("given path is not a valid folder")
	}

	settings.Sources = append(settings.Sources, MusicSource{
		Provider: files,
		Name:     pathStat.Name(),
		Url:      path,
	})

	if err := f.settings.SetSettings(*settings); err != nil {
		return err
	}

	go f.ScanFolder(path)

	return nil
}

func (f *FilesProvider) ScanFolder(folderPath string) error {

	filepath.WalkDir(folderPath, func(path string, d fs.DirEntry, err error) error {
		if path == folderPath {
			return nil
		}

		if d.IsDir() {

			// fmt.Printf("- %s | %s\n ", path, d.Name())
			return nil
		}

		// fmt.Printf("  - %s | %s\n", path, d.Name())
		return nil
	})

	return nil

}
