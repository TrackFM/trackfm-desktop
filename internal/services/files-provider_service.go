package services

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"trackfm/db/generated"
	"trackfm/internal/utils"

	"github.com/dhowden/tag"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type FilesProvider struct {
	app      *application.App
	db       *generated.Queries
	settings *SettingsService
}

func NewFilesProviderService(app *application.App, db *generated.Queries, settingsService *SettingsService) *FilesProvider {
	return &FilesProvider{
		app,
		db,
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

	for i := 0; i < len(settings.Sources); i++ {
		s := settings.Sources[i]
		if s.Provider != files {
			continue
		}
		switch utils.PathPos(s.Url, path) {
		case 0:
			return fmt.Errorf("local folder already configured as a music source")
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
			return nil
		}

		f, _ := os.Open(path)
		defer f.Close()
		t, err := tag.ReadFrom(f)
		if err != nil {
			return nil
		}

		// musicbrainzid := ""

		raw := t.Raw()
		MBZtags, err := utils.ParseMBZTags(raw)
		if err == nil {
			if MBZtags.AlbumId != "" {
			}
			if MBZtags.ReleaseGroupId != "" {
				fmt.Println(MBZtags.ReleaseGroupId)
			}
		}

		// if musicbrainzid != "" {
		// 	utils.GetDataFromMbzId("recording", musicbrainzid)
		// }

		// first if musicbrainzid tag use it else use tags for artis title etc

		return nil
	})

	return nil
}
